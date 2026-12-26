import assert from "node:assert/strict";
import { fixture as common } from "./rounded-ui.mjs";
import { wave } from "./clip.mjs";
const id = (n) => "10000000-0000-4000-8000-" + String(n).padStart(12, "0");
const sections = ["LISTENING", "READING"].map((type, i) => ({
  type,
  title: i ? "The town library" : "Opening hours",
  versionId: id(i + 1),
  id: id(i + 3),
}));
const plan = {
  id: id(5),
  title: "Community services",
  track: "Academic",
  minutes: 10,
  state: "REVIEWED",
  sections,
  evidence: "Synthetic review",
};
let exam,
  phase = "draft",
  partial = true,
  timeoutAt;
function current(position) {
  const ref = sections[position - 1];
  return {
    position,
    revision: 0,
    answers: {},
    content: {
      ...ref,
      prompt:
        position === 1 ? "Listen for the opening time." : "The library opens at nine on Saturdays.",
      questions: [{ id: "q", prompt: "When does the library open?", choices: ["Nine", "Ten"] }],
    },
  };
}
export function fixture(request, url) {
  const path = url.pathname.slice(7),
    method = request.method(),
    reply = (body) => ({ body });
  if (method !== "GET") {
    assert.equal(request.headers()["x-csrf-token"], "synthetic-csrf");
    if (method === "POST") assert.ok(request.headers()["idempotency-key"]);
  }
  for (const section of sections) {
    if (path === "/admin/content/items/" + section.id + "/versions/" + section.versionId)
      return reply({
        ...section,
        id: section.versionId,
        revision: 1,
        track: plan.track,
        state: "PUBLISHED",
        body: { minutes: 5 },
      });
  }
  if (path === "/admin/content/items")
    return reply(
      sections.map((row) => ({
        ...row,
        id: row.versionId,
        item_id: row.id,
        track: plan.track,
        state: "PUBLISHED",
        revision: 1,
        author_id: "someone-else",
      })),
    );
  if (path === "/admin/content/exams") return reply(phase === "draft" ? [] : [plan]);
  if (path === "/admin/content/exams/review") {
    assert.equal(request.postDataJSON().listening, id(1));
    phase = "review";
    return reply(plan);
  }
  if (path === "/admin/content/exams/" + plan.id + "/publish") {
    plan.state = "PUBLISHED";
    return reply(plan);
  }
  if (path === "/content/exams")
    return reply(
      plan.state === "PUBLISHED"
        ? [
            plan,
            {
              ...plan,
              id: id(17),
              title: "Education and technology",
              minutes: 75,
              sections: [
                ...sections,
                { id: id(18), type: "WRITING" },
                { id: id(19), type: "SPEAKING" },
              ],
            },
          ]
        : [],
    );
  if (path === "/practice/exams" && method === "GET") return reply(exam ? [exam] : []);
  if (path === "/practice/exams" && method === "POST") {
    assert.equal(request.postDataJSON().blueprintId, plan.id);
    exam = {
      ...plan,
      id: id(6),
      state: "ACTIVE",
      startedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 600000).toISOString(),
      section: current(1),
    };
  }
  if (path.startsWith("/practice/exams")) {
    if (path.includes("/sections/")) {
      const input = request.postDataJSON();
      assert.equal(input.expectedRevision, exam.section.revision);
      if (method === "PATCH") {
        exam.section.answers = exam.section.position === 3
          ? (input.writing?.trim() ? { writing: input.writing } : {})
          : input.answers;
        exam.section.revision++;
      } else if (exam.section.position === 1) exam.section = current(2);
      else {
        delete exam.section;
        exam.state = "SUBMITTED";
        exam.results = sections.map((s, i) => ({
          type: s.type,
          attemptId: id(7 + i),
          total: 1,
          answered: 1 - i,
        }));
      }
    }
    if (timeoutAt) {
      if (timeoutAt === "start") timeoutAt = Date.now() + 1200;
      if (Date.now() < timeoutAt)
        return reply({
          ...exam,
          state: "ACTIVE",
          results: undefined,
          section: current(2),
          expiresAt: new Date(timeoutAt).toISOString(),
          serverNow: new Date().toISOString(),
        });
      exam.state = "EXPIRED";
    }
    return reply({ ...exam, serverNow: new Date().toISOString() });
  }
  if (path.startsWith("/assessments/by-attempt/")) {
    assert.notEqual(exam.state, "ACTIVE");
    const listening = path.endsWith(id(7));
    if (!listening && partial) {
      partial = false;
      return reply({ attemptId: id(8), status: "QUEUED" });
    }
    return reply({
      attemptId: listening ? id(7) : id(8),
      status: "COMPLETED",
      feedback: { [listening ? "listeningReview" : "readingReview"]: [{ correct: listening }] },
    });
  }
  return common(request, url);
}
export async function check(page, origin, artifacts) {
  const click = (name) => page.getByRole("button", { name, exact: true }).click();
  page.on("dialog", (d) => d.accept());
  await page.route("**/content/items/*/audio?*", (route) =>
    route.fulfill({ body: wave, contentType: "audio/wav" }),
  );
  await page.goto(origin + "/#admin");
  await click("Content");
  await page.getByRole("navigation", { name: "Content tools" }).getByRole("button", { name: "Mock exams", exact: true }).click();
  await page.getByText("Review a timed exam").click();
  await page.getByLabel("Exam title").fill(plan.title);
  await page.getByRole("combobox", { name: "Listening revision" }).selectOption(id(1));
  await page.getByRole("combobox", { name: "Reading revision" }).selectOption(id(2));
  await page
    .getByRole("region", { name: "Exam blueprints" })
    .getByLabel("Review evidence")
    .fill("Synthetic review");
  await click("Confirm exam review");
  await click("Publish exam");
  await page.getByRole("button", { name: "Retire exam" }).waitFor();
  await page.goto(origin + "/#exam-center");
  await page.getByText("Education and technology").waitFor();
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: artifacts + "/mock-tests-" + width + ".png",
      animations: "disabled",
    });
  }
  await click("Full test");
  await click("Start exam");
  await page.getByText("Speaking requires a microphone.").waitFor();
  await click("Cancel");
  await click("Listening + Reading");
  await click("Start exam");
  await page
    .getByRole("dialog")
    .getByText(/timer continues/)
    .waitFor();
  await page.getByRole("dialog").screenshot({ path: artifacts + "/mock-confirm.png" });
  await page.keyboard.press("Escape");
  await click("Start exam");
  await click("Cancel");
  await click("Start exam");
  await click("Start timer");
  await page.getByRole("timer").waitFor();
  assert.equal(await page.getByText("AI Coach", { exact: true }).count(), 0);
  assert.equal(await page.getByText(/transcript|shadowing|hint/i).count(), 0);
  await page.getByLabel("Nine").check();
  await page.getByText("1 / 1 saved").waitFor();
  await page.reload();
  assert.ok(await page.getByLabel("Nine").isChecked());
  for (const width of [320, 390, 768, 1024, 1280, 1680]) {
    await page.setViewportSize({ width, height: 950 });
    await page.evaluate(() => document.fonts.ready);
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      "overflow " + width,
    );
    if ([390, 1680].includes(width))
      await page.screenshot({ path: artifacts + "/exam-" + width + ".png" });
  }
  await click("Submit Listening");
  await page.getByText("The town library", { exact: true }).waitFor();
  await click("Exam Center");
  await click("Resume exam");
  await click("Finish exam");
  await page.getByText(/Reading · Pending/).waitFor();
  assert.equal(await page.getByText(/correct overall/).count(), 0);
  await click("Refresh exam results");
  await page.getByText("1 / 2 correct overall").waitFor();
  await click("Exam Center");
  await click("Exam results");
  await page.getByText("1 / 2 correct overall").waitFor();
  // Resume a four-section attempt directly in Writing with an existing revision.
  const completed = exam;
  exam = {
    ...exam,
    state: "ACTIVE",
    results: undefined,
    sectionCount: 4,
    section: {
      position: 3,
      revision: 4,
      answers: { writing: "Existing draft" },
      content: { type: "WRITING", title: "Public spaces", prompt: "Describe your town.", questions: [] },
    },
  };
  await page.reload();
  const essay = page.getByLabel("Your essay");
  await essay.waitFor();
  assert.equal(await essay.inputValue(), "Existing draft");
  await essay.fill("First change");
  await essay.fill("Second change");
  await page.getByText(/No unsaved edits/).waitFor();
  assert.equal(exam.section.revision, 5);
  assert.equal(exam.section.answers.writing, "Second change");
  await essay.fill("");
  await click("Save essay");
  await page.getByText("No saved response", { exact: true }).waitFor();
  assert.equal(exam.section.revision, 6);
  await essay.fill("   ");
  await page.waitForTimeout(1100);
  assert.equal(exam.section.revision, 6, "Empty drafts must not trigger a save loop");
  assert.equal(await page.getByRole("button", { name: "Submit Writing" }).isEnabled(), true);
  console.log("PASS Writing debounce, explicit clear and blank draft stability");
  exam = completed;
  timeoutAt = "start";
  await page.reload();
  await page.getByRole("timer").waitFor();
  await page.getByRole("heading", { name: "Time up" }).waitFor();
  assert.equal(await page.getByRole("radio").count(), 0);
  console.log(
    "PASS Expiry, Admin review and publication, timed room, autosave, reload, resume, partial and complete results, history and six widths",
  );
}
