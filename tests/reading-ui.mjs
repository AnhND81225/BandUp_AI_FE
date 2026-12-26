import assert from "node:assert/strict";
import { fixture as common } from "./rounded-ui.mjs";
import { wave } from "./clip.mjs";
const listening = process.argv.includes("--listening");
const id = (n) => "10000000-0000-4000-8000-" + String(n).padStart(12, "0");
const content = {
  type: "READING",
  id: id(1),
  versionId: id(2),
  title: "A library on wheels",
  minutes: 5,
  track: "Academic",
  prompt:
    "The mobile library stops in three villages every week. It carries books and maps.\n\nLast winter, the library added a Saturday stop so that more families could visit.",
  source: { label: "Synthetic passage", attribution: "Browser test" },
  questions: [
    {
      id: "q1",
      prompt: "How frequently does the service visit?",
      choices: ["Every month", "Once a week", "Every day"],
    },
    {
      id: "q2",
      prompt: "What changed last winter?",
      choices: ["A new Saturday stop", "A new vehicle"],
    },
    { id: "q3", prompt: "Which day was added to the schedule?", choices: ["Monday", "Saturday"] },
  ],
};
if (listening)
  Object.assign(content, {
    type: "LISTENING",
    prompt: "Listen for dates.",
    durationMs: 2000,
    audioHash: "a".repeat(64),
  });
const word = {
  lemma: "mobile",
  sense: "able to move from place to place",
  context: "The mobile library stops in three villages every week.",
};
let attempt,
  card,
  reads = 0;
export function fixture(request, url) {
  const path = url.pathname.slice("/api/v1".length),
    method = request.method();
  const reply = (body) => ({ body });
  if (method !== "GET") assert.equal(request.headers()["x-csrf-token"], "synthetic-csrf");
  if (path === "/content/items" && url.searchParams.get("type") === content.type)
    return reply({ items: [content], nextCursor: null });
  if (path === "/practice/attempts") {
    if (method === "GET")
      return reply(
        attempt ? [{ ...attempt, contentType: content.type, title: content.title }] : [],
      );
    assert.equal(request.postDataJSON().contentVersionId, content.versionId);
    attempt = {
      id: id(3),
      content,
      state: "DRAFT",
      revision: 0,
      text: "",
      startedAt: new Date().toISOString(),
    };
    return reply(attempt);
  }
  const base = "/practice/attempts/" + id(3);
  if (path === base) return reply(attempt);
  if (path === base + "/answers") {
    const { expectedRevision, ...body } = request.postDataJSON();
    assert.equal(expectedRevision, attempt.revision);
    attempt = { ...attempt, text: JSON.stringify(body), revision: attempt.revision + 1 };
    return reply(attempt);
  }
  if (path === base + "/submit") {
    assert.equal(request.postDataJSON().expectedRevision, 1);
    assert.ok(request.headers()["idempotency-key"]);
    attempt = { ...attempt, state: "SUBMITTED", revision: 2 };
    return reply(attempt);
  }
  if (path === "/assessments/by-attempt/" + id(3)) {
    assert.equal(attempt.state, "SUBMITTED");
    if (!reads++) return { status: 404, body: { detail: "Not yet delivered" } };
    return reply({
      attemptId: id(3),
      id: id(4),
      status: "COMPLETED",
      feedback: listening
        ? {
            transcript: [
              { startMs: 0, endMs: 800, text: "Once every week." },
              { startMs: 900, endMs: 2000, text: "Saturday service." },
            ],
            listeningReview: [
              {
                questionId: "q3",
                answer: 1,
                cue: 1,
                answered: true,
                correct: false,
                explanation: "The recording mentions Saturday.",
              },
              {
                questionId: "q1",
                answer: 1,
                cue: 0,
                answered: true,
                correct: true,
                explanation: "Weekly.",
              },
              {
                questionId: "q2",
                answer: 0,
                cue: 1,
                answered: false,
                correct: false,
                explanation: "New service.",
              },
            ],
          }
        : {
            vocabulary: [word],
            readingReview: [
              {
                questionId: "q3",
                answer: 1,
                quote: "a Saturday stop",
                answered: true,
                correct: false,
                kind: "DISTRACTOR",
                explanation: "The new stop runs on Saturday.",
              },
              {
                questionId: "q1",
                answer: 1,
                quote: "every week",
                answered: true,
                correct: true,
                kind: "PARAPHRASE",
                explanation: "Weekly means once a week.",
              },
              {
                questionId: "q2",
                answer: 0,
                quote: "added a Saturday stop",
                answered: false,
                correct: false,
                kind: "DISTRACTOR",
                explanation: "The timetable changed.",
              },
            ],
          },
    });
  }
  if (path === "/profile/vocabulary") {
    if (method === "GET") return reply({ items: card ? [card] : [], nextCursor: null });
    assert.deepEqual(request.postDataJSON(), { evaluationId: id(4), index: 0 });
    const created = !card;
    card = { id: id(5), ...word };
    return reply({ created, id: card.id });
  }
  return common(request, url);
}
export async function checkReading(page, origin, artifacts) {
  const click = (name) => page.getByRole("button", { name, exact: true }).click();
  await page.goto(origin + "/#learning-hub");
  if (listening)
    await page.route("**/content/items/*/audio?*", (route) => {
      assert.equal(new URL(route.request().url()).searchParams.get("versionId"), content.versionId);
      return route.fulfill({ body: wave, contentType: "audio/wav" });
    });
  await click(listening ? "Open Listening" : "Open Reading");
  await click(listening ? "Start listening" : "Start passage");
  await page.getByText(content.title, { exact: true }).waitFor();
  assert.equal(await page.locator("input:checked").count(), 0);
  assert.equal(await page.getByText(word.sense).count(), 0);
  assert.equal(await page.getByText("Show evidence").count(), 0);
  assert.equal(await page.getByText("Transcript", { exact: true }).count(), 0);
  const progress = page.getByRole("progressbar", { name: "Questions answered" });
  assert.equal(await progress.getAttribute("value"), "0");
  if (listening) {
    const panel = await page.locator(".listening-panel").boundingBox();
    const player = await page.locator(".listen-original").boundingBox();
    assert.ok(player.width >= panel.width - 2);
    await click("Forward 10 seconds");
    await click("Back 10 seconds");
    assert.equal(await page.getByText("Transcript", { exact: true }).count(), 0);
  } else {
    await click("Hint");
    const assisted = page.getByLabel("I used help on this passage");
    assert.ok(await assisted.isChecked());
    await click("Hint");
    assert.ok(await assisted.isDisabled());
    const paragraph = page.locator(".studio-paragraph").first();
    await paragraph.click();
    assert.equal(await paragraph.getAttribute("aria-pressed"), "true");
    await paragraph.click();
    assert.equal(await paragraph.getAttribute("aria-pressed"), "false");
  }
  await page.getByLabel("Once a week").check();
  assert.equal(await progress.getAttribute("value"), "1");
  await page.getByLabel("Monday").check();
  assert.equal(await progress.getAttribute("value"), "2");
  const focusedQuestion = (index) =>
    page
      .locator(".studio-questions > article")
      .nth(index)
      .evaluate((el) => el === document.activeElement);
  await click("Question 1 · Answered");
  assert.ok(await focusedQuestion(0));
  await click("Unanswered · 1");
  assert.ok(await focusedQuestion(1));
  assert.equal(
    await page.locator(".reading-choice[data-result], .reading-evidence, .listen-lines").count(),
    0,
  );
  await click("Save draft");
  await page.getByText("Answers saved").waitFor();
  await page.reload();
  assert.ok(await page.getByLabel("Once a week").isChecked());
  await page.getByRole("button", { name: "Question 2 · Unanswered" }).waitFor();
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 950 });
    await page.mouse.move(0, 0);
    await page.evaluate(async () => {
      window.scrollTo(0, 0);
      await document.fonts.ready;
    });
    await page.screenshot({
      path: artifacts + (listening ? "/listening-draft-" : "/reading-draft-") + width + ".png",
      animations: "disabled",
      fullPage: true,
    });
  }
  await page.setViewportSize({ width: 1440, height: 950 });
  page.once("dialog", (dialog) => dialog.accept());
  await click("Submit answers");
  await page.getByText("1 / 3 correct").waitFor();
  await page.getByText(/Skipped · A new Saturday stop/).waitFor();
  const byType = page.getByText("Review by question type", { exact: true });
  assert.equal(await byType.count(), listening ? 0 : 1);
  if (!listening) {
    await byType.click();
    await page.getByText(/^Distractors · 0\/2/).waitFor();
    await byType.click();
  }
  await click("Question 1 · Correct");
  assert.ok(await focusedQuestion(0));
  await click("Question 3 · Incorrect");
  assert.ok(await focusedQuestion(2));
  assert.equal(
    (await page.locator('.reading-choice[data-result="incorrect"]').innerText()).trim(),
    "Monday",
  );
  await click("Review mistakes · 2");
  assert.ok(await focusedQuestion(1));
  assert.equal(await page.locator('.reading-choice[data-result="correct"]').count(), 3);
  if (listening)
    await page
      .locator(".reading-evidence blockquote")
      .filter({ hasText: "Once every week." })
      .waitFor();
  if (listening) {
    await page.getByText("Transcript", { exact: true }).waitFor();
    await page.getByRole("button", { name: "0.75×", exact: true }).click();
    if (
      (await page
        .locator("audio")
        .first()
        .evaluate((el) => el.playbackRate)) !== 0.75
    )
      throw Error("Playback rate");
    await click("Mute Listening recording");
    await click("Play Listening recording");
    await page.locator(".listen-lines [aria-current]").first().waitFor();
    await click("Pause Listening recording");
    await click("Unmute Listening recording");
    await page.getByRole("button", { name: "Replay evidence" }).first().click();
    await page.waitForFunction(() => document.querySelector("audio").currentTime > 0);
    await page.waitForFunction(
      () =>
        document.querySelector("audio").paused && document.querySelector("audio").currentTime < 1,
    );
    assert.equal(
      await page.getByRole("button", { name: "Record my voice", exact: true }).count(),
      0,
    );
    await page.getByLabel(/I agree to record/).check();
    await click("Record my voice");
    await page.getByText("Stop recording").waitFor();
    await page.waitForTimeout(1600);
    await click("Stop recording");
    await page.locator('audio[aria-label="Your voice"]').waitFor({ state: "attached" });
    await click("Play Your voice");
    await page.waitForFunction(
      () => document.querySelector('audio[aria-label="Your voice"]').currentTime > 0,
    );
    for (const width of [1680, 390, 320]) {
      await page.setViewportSize({ width, height: 950 });
      const panel = page.locator(".listening-panel");
      assert.ok(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
      await panel.screenshot({ path: artifacts + "/listening-panel-" + width + ".png" });
    }
    await click("Discard recording");
    await page.getByLabel(/I agree to record/).uncheck();
  } else {
    await page.getByRole("button", { name: "Show evidence" }).first().click();
    assert.equal(await page.locator("mark").innerText(), "every week");
    await click("Back to question 1");
    assert.ok(await focusedQuestion(0));
  }
  for (const width of [1680, 1280, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 950 });
    await page.evaluate(() => {
      window.scrollTo({ top: 0, behavior: "instant" });
      return document.fonts.ready;
    });
    await page.waitForTimeout(300);
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      "overflow " + width,
    );
    if ([1680, 390].includes(width))
      await page.screenshot({
        path: artifacts + (listening ? "/listening-review-" : "/reading-review-") + width + ".png",
        fullPage: true,
      });
  }
  if (listening)
    return console.log(
      "PASS Listening draft, delayed score, skipped answer, transcript, audio replay, consent, local fake microphone playback control, discard and six widths",
    );
  await click("mobile");
  await click("Save mobile");
  await page.getByText("Saved to My vocabulary").waitFor();
  await page.reload();
  await click("Save mobile");
  await page.getByText("Already in My vocabulary").waitFor();
  await page.getByText("Open Knowledge Hub", { exact: true }).click();
  await page.getByText("My vocabulary", { exact: true }).click();
  await click("Reveal meaning");
  await page.getByText(word.sense).waitFor();
  await click("Finish practice");
  await page.getByText("Practice complete.").waitFor();
  console.log(
    "PASS Reading blank answers, draft recovery, submission, delayed grading, skipped answer, passage evidence, six widths, duplicate save and finite vocabulary deck",
  );
}
