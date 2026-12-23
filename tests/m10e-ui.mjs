import assert from "node:assert/strict";
import { fixture as common } from "./rounded-ui.mjs";
const id = (n) => "10000000-0000-4000-8000-" + String(n).padStart(12, "0");
const word = {
  id: id(1),
  revision: 0,
  lemma: "shelter",
  topic: "Housing",
  ipa: "/ˈʃeltə/",
  collocation: "seek shelter",
  context: "We found shelter.",
  sense: "protection",
};
const lesson = {
  topic: "past-simple",
  rule: "Use the past for completed actions.",
  example: "She ran home.",
  sentence: "He go yesterday.",
  correction: "He went yesterday.",
  explanation: "Went is the past of go.",
};
const row = {
  id: id(2),
  versionId: id(3),
  title: "Past simple",
  track: "Academic",
  skillId: "grammar.tense",
};
const q = {
  id: "context",
  prompt: "Last night we ___ late.",
  choices: ["arrived", "arrive"],
  answer: 0,
  explanation: "Last night is over.",
};
const attempt = {
  id: id(4),
  revision: 0,
  state: "DRAFT",
  text: "",
  content: {
    ...row,
    type: "TRANSFER",
    questions: [{ id: q.id, prompt: q.prompt, choices: q.choices }],
  },
};
const batches = [
  [word],
  [
    { ...word, id: id(50), lemma: "second" },
    { ...word, id: id(51), lemma: "third" },
    { ...word, id: id(52), lemma: "fourth",lastRating:"HARD",revision:1 },
  ],
  [],
];
let reviewed = 0,
  draft = false,
  unchecked = false;
export function fixture(request, url) {
  const path = url.pathname.slice(7),
    method = request.method(),
    reply = (body) => ({ body });
  if (method !== "GET") assert.equal(request.headers()["x-csrf-token"], "synthetic-csrf");
  if (path === "/admin/content/knowledge/sources")
    return reply([
      {
        id: id(8),
        title: "Synthetic source",
        rights_status: "VERIFIED",
        checked_at: unchecked ? null : "2026-01-01T00:00:00Z",
        allowed_uses: ["DISPLAY"],
      },
    ]);
  if (path === "/admin/content/grammar/templates")
    return reply([{ title: row.title, skillId: row.skillId, grammar: lesson, questions: [q] }]);
  if (path === "/admin/content/bank") {
    const data = request.postDataJSON();
    assert.equal(data.grammar.topic, lesson.topic);
    assert.equal(data.type, "TRANSFER");
    draft = true;
    return reply({ state: "DRAFT" });
  }
  if (path === "/profile/vocabulary/notes") {
    assert.equal(request.postDataJSON().origin, "LISTENING");
    assert.equal(request.postDataJSON().lemma, "workshop");
    return reply({ id: id(110), created: true });
  }
  if (path === "/profile/vocabulary/stats")
    return reply({ total: 4, due: 1, recalled: 3, retained: 1, reviews: 4 });
  if (path === "/profile/vocabulary")
    return reply({
      items: [
        word,
        ...["orchard", "harvest", "gather", "meadow", "valley"].map((lemma, i) => ({
          id: id(30 + i),
          revision: 1, lastRating: "AGAIN",
          lemma,
          sense: "Test meaning",
          context: "A walk through the valley.",
        })),
      ],
      nextCursor: null,
    });
  if (path === "/profile/vocabulary/due")
    return reply({ items: batches[reviewed === 0 ? 0 : reviewed < 4 ? 1 : 2] });
  if (path.endsWith("/review") && path.startsWith("/profile/vocabulary/")) {
    const card = batches.flat()[reviewed];
    assert.equal(path, "/profile/vocabulary/" + card.id + "/review");
    assert.ok(request.headers()["idempotency-key"]);
    assert.deepEqual(request.postDataJSON(), {
      expectedRevision: card.revision,
      rating: ["GOOD", "AGAIN", "EASY","HARD"][reviewed],
    });
    reviewed++;
    return reply({ id: card.id,rating:request.postDataJSON().rating, revision:card.revision+1, nextReviewAt: "2026-12-17T09:00:00Z" });
  }
  if (path === "/content/grammar")
    return reply([
      { ...row, lesson, attribution: "Test only" },
      ...[
        "Past continuous",
        "Past perfect",
        "Present simple",
        "Future continuous",
        "Articles",
        "Subject–verb agreement",
      ].map((title, i) => ({ ...row, title, versionId: id(40 + i), lesson })),
    ]);
  if (path === "/practice/sessions" && method === "POST") {
    assert.equal(request.postDataJSON().mode, "INDEPENDENT");
    return reply({ id: id(6) });
  }
  if (path === "/practice/attempts" && method === "POST") {
    assert.equal(request.postDataJSON().contentVersionId, row.versionId);
    return reply(attempt);
  }
  if (path === "/practice/attempts/" + attempt.id) return reply(attempt);
  if (path === "/practice/attempts/" + attempt.id + "/answers") {
    const data = request.postDataJSON();
    assert.equal(data.assisted, false);
    assert.equal(data.answers.context, 0);
    attempt.text = JSON.stringify(data);
    attempt.revision++;
    return reply(attempt);
  }
  if (path === "/practice/attempts/" + attempt.id + "/submit") {
    attempt.state = "SUBMITTED";
    return reply(attempt);
  }
  if (path === "/assessments/by-attempt/" + attempt.id) {
    assert.equal(attempt.state, "SUBMITTED");
    return reply({
      id: id(7),
      status: "COMPLETED",
      projectionStatus: "APPLIED",
      feedback: {
        status: "COMPLETED",
        coverage: [{ questionId: q.id, skillId: row.skillId, answered: true, correct: true }],
        findings: [],
      },
    });
  }
  if (path === "/profile/dashboard") {
    const payload = common(request, url);
    const skill = payload.body.skills.items[0];
    payload.body.skills.items = [
      {
        ...skill,
        id: "grammar",
        label: "Grammar",
        objective: "Choose forms that express the intended meaning accurately",
      },
      {
        ...skill,
        parentId: "grammar",
        id: "grammar.agreement",
        label: "Agreement",
        objective: "Match subjects and finite verbs",
      },
      {
        ...skill,
        parentId: "grammar",
        id: "grammar.articles",
        label: "Articles",
        objective: "Signal general and identifiable references",
      },
      {
        ...skill,
        parentId: "grammar",
        id: row.skillId,
        label: "Tense",
        objective: "Keep time references coherent",
      },
      {
        ...skill,
        id: "writing",
        label: "Writing",
        objective: "Communicate a clear response to the task",
      },
      {
        ...skill,
        parentId: "writing.task1",
        id: "writing.task1.overview",
        label: "Overview",
        objective: "Summarise key features",
      },
      {
        ...skill,
        parentId: "writing",
        id: "writing.task1",
        label: "Task 1 reporting",
        objective: "Describe the key trends",
      },
    ];
    payload.body.mistakes = [
      {
        id: id(12),
        skillId: row.skillId,
        patternKey: "tense",
        state: "RECURRING",
        attemptCount: 2,
        independentAttemptCount: 2,
      },
    ];
    return payload;
  }
  return common(request, url);
}
export async function check(page, origin, artifacts) {
  const click = (name) => page.getByRole("button", { name, exact: true }).click();
  const open = (name) => page.getByText(name, { exact: true }).click();
  await page.goto(origin + "/#admin");
  await click("Content");
  await page.getByRole("navigation", { name: "Content tools" }).getByRole("button", { name: "Grammar", exact: true }).click();
  await open("Create grammar lesson");
  const form = page.locator("form").filter({ hasText: "Grammar template" });
  await form.getByLabel("Verified source").selectOption(id(8));
  await form.getByLabel("Independent reviewer ID").fill("reviewer");
  await form.getByLabel("Difficulty").fill("B1");
  await form.getByLabel("Review window in days").fill("21");
  await form.getByLabel("Coverage review reference").fill("test");
  await click("Save grammar draft");
  await page.getByText(/Draft saved. Open Advanced/).waitFor();
  assert.ok(draft);
  unchecked = true;
  await page.reload();
  await click("Content");
  await page.getByRole("navigation", { name: "Content tools" }).getByRole("button", { name: "Grammar", exact: true }).click();
  await open("Create grammar lesson");
  await page.getByText(/No verified source has current display rights/).waitFor();
  assert.ok(await form.getByRole("button", { name: "Save grammar draft" }).isDisabled());
  unchecked = false;
  await page.goto(origin + "/#knowledge-hub");
  await open("My vocabulary");
  await page.getByText("Save a word", { exact: true }).click();
  const note = page.locator(".language-tool");
  await note.locator('[name="origin"]').selectOption("Listening");
  await note.getByLabel("Word or phrase").fill("workshop");
  await note.getByLabel("Meaning").fill("practical class");
  await note.getByLabel("Example sentence").fill("No matching word.");
  await click("Save personal card");
  await note.getByRole("alert").waitFor();
  await note.getByLabel("Example sentence").fill("We ran a workshop.");
  await click("Save personal card");
  await note.getByText(/Added to My vocabulary/).waitFor();
  await page.getByText("Save a word", { exact: true }).click();
  await page.getByLabel("Practise on this page").selectOption("topic-Housing");
  assert.equal(await page.getByRole("button", { name: /02 orchard/ }).count(), 0);
  await page.getByLabel("Practise on this page").selectOption("");
  await page.getByRole("button", { name: /02 orchard/ }).click();
  await page.getByRole("heading", { name: "orchard" }).waitFor();
  await page.getByText("Last rating · Again").waitFor();
  const flip = page.getByRole("button", { name: "Flip flashcard" });
  await flip.press("Enter");
  await page.getByText("Test meaning", { exact: true }).waitFor();
  await flip.press("Space");
  assert.equal(await flip.getAttribute("aria-pressed"), "false");
  await page.getByRole("button", { name: /01 shelter/ }).click();
  await click("Reveal meaning");
  await page.locator(".study-studio").screenshot({ animations: "disabled", path: artifacts + "/vocabulary-1680.png" });
  await click("Hide meaning");
  assert.equal(await page.getByText(word.sense, { exact: true }).count(), 0);
  await click("Reveal meaning");
  await click("Next word");
  await click("Previous word");
  await page.getByRole("heading", { name: word.lemma }).waitFor();
  await page.locator(".word-cover mark").waitFor();
  await page.setViewportSize({ width: 320, height: 900 });
  await click("Reveal meaning");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await page.setViewportSize({ width: 390, height: 900 });
  await page.getByRole("combobox", { name: "Words" }).selectOption("5");
  await page.getByRole("heading", { name: "valley" }).waitFor();
  await page.locator(".study-studio").screenshot({ animations: "disabled", path: artifacts + "/vocabulary-390.png" });
  await page.setViewportSize({ width: 1680, height: 1050 });
  await open("Due for review");
  await flip.click();
  await flip.click();
  assert.equal(reviewed, 0);
  await click("Show meaning");
  await page.locator(".review-deck").screenshot({ animations: "disabled", path: artifacts + "/due-review.png" });
  await click("Good");
  await page.getByRole("heading", { name: "second", exact: true }).waitFor();
  await click("Next");
  await page.getByRole("heading", { name: "third", exact: true }).waitFor();
  await click("Previous");
  assert.equal(reviewed,1);
  await click("Show meaning");
  await click("Again");
  await page.getByRole("heading", { name: "third", exact: true }).waitFor();
  await click("Show meaning");
  await click("Easy");
  await page.getByText("Last rating · Hard").waitFor();
  await page.setViewportSize({width:320,height:850});
  await flip.press("Enter");
  assert.equal(await page.locator(".study-ratings button").count(),4);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.getByRole("button",{name:"Hard",exact:true}).press("Enter");
  await page.setViewportSize({width:1680,height:1050});
  await page.getByText("Review complete.").waitFor();
  await page.reload();
  await open("Due for review");
  await page.getByText(/No cards due/).waitFor();
  await open("Due for review");
  await open("Grammar practice");
  await page.getByRole("button", { name: /02 Past continuous/ }).click();
  await page.getByRole("heading", { name: "Past continuous" }).waitFor();
  await page.getByRole("button", { name: /01 Past simple/ }).click();
  await click("Choose");
  await page.getByLabel(lesson.correction, { exact: true }).check();
  await click("Check practice");
  await page.getByText("Matches the example").waitFor();
  await click("Fill the gap");
  await page.getByLabel("Missing word").fill("go");
  await click("Check practice");
  await page.getByText("Compare with the model").waitFor();
  await page.getByLabel("Missing word").fill("went");
  await click("Check practice");
  await page.getByText("Matches the example").waitFor();
  await click("Word order");
  for (const part of lesson.correction.split(" ")) await click(part);
  await click("Check practice");
  await page.getByText("Matches the example").waitFor();
  await click("Rewrite");
  const rewrite = page.getByLabel("Your rewrite");
  await rewrite.fill("Yesterday he went.");
  await click("Compare with example");
  await page.getByText("Suggested rewrite").waitFor();
  await click("Try again");
  assert.ok(await rewrite.evaluate((el) => el === document.activeElement));
  await rewrite.fill(lesson.correction);
  await click("Compare with example");
  await page.getByText("Matches the example").waitFor();
  assert.equal(await page.locator(".study-diff ins").textContent(), "went");
  await rewrite.fill("");
  assert.equal(await page.getByText(lesson.explanation).count(), 0);
  await rewrite.fill(lesson.correction);
  await click("Compare with example");
  await page.getByText(lesson.explanation).waitFor();
  for (const width of [320, 390, 768, 1024, 1280, 1680]) {
    await page.setViewportSize({ width, height: 1050 });
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      "overflow " + width,
    );
    if ([390, 1680].includes(width))
      await page
        .locator(".study-studio")
        .screenshot({ path: artifacts + "/grammar-" + width + ".png" });
  }
  await click("Start independent check");
  await page.getByLabel("arrived", { exact: true }).check();
  await click("Save answers");
  await click("Submit saved answers");
  await page.getByText(/· Correct/).waitFor();
  await click("View evidence in Skill Tree");
  await page.waitForURL("**/#my-progress");
  for (const destination of ["my-progress", "today"]) {
    await page.goto(origin + "/#" + destination);
    if (destination === "today") {
      await click("View details");
      await open("Learning record");
    }
    if (destination === "my-progress") {
      const groups = page.locator(".skill-groups");
      const grammar = groups.locator('[data-skill="grammar"] > summary');
      await grammar.waitFor();
      assert.equal(await groups.locator('[data-skill="grammar"] a').count(), 3);
      assert.equal(
        await groups.locator('[data-skill="writing"] [data-skill="writing.task1"] article').count(),
        1,
      );
      for (const width of [320, 390, 768, 1024, 1280, 1680]) {
        await page.setViewportSize({ width, height: 1400 });
        await groups.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
        assert.ok(await groups.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
        if ([390, 1680].includes(width))
          await groups.screenshot({ path: artifacts + "/skills-" + width + ".png" });
      }
      await grammar.press("Enter");
      assert.ok(await groups.getByRole("link", { name: "Practise verb tenses" }).isHidden());
      await grammar.press("Space");
      assert.ok(await groups.getByRole("link", { name: "Practise verb tenses" }).isVisible());
    }
    await page.getByRole("link", { name: "Practise verb tenses" }).first().click();
    await page.getByLabel("Your rewrite").waitFor();
  }
  console.log(
    "PASS Admin grammar draft, due review, reload, guided correction, six widths, independent check and progress navigation",
  );
}
