// Built application, synthetic API fixtures only. Does not run server.ts or load env files.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { resolve, extname } from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(fileURLToPath(new URL("../dist/", import.meta.url)));
const artifacts = fileURLToPath(new URL("../artifacts/journey/", import.meta.url));
const { chromium } = await import(process.env.BANDUP_PLAYWRIGHT_MODULE || "playwright");
const server = createServer(async (request, response) => {
  const path = resolve(root, "." + new URL(request.url, "http://localhost").pathname);
  if (path !== root && !path.startsWith(root + "/")) return response.writeHead(403).end();
  try {
    const file=await readFile(path === root ? resolve(root, "index.html") : path);
    response.writeHead(200, {
      "Content-Type":
        { ".js": "text/javascript", ".css": "text/css", ".html": "text/html" }[extname(path)] ||
        (path === root ? "text/html" : "application/octet-stream"),
    });
    response.end(file);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.BANDUP_TEST_CHROME || undefined,
});

const { fixture } = await import("./rounded-ui.mjs");
const context = await browser.newContext({ reducedMotion: "reduce" });
const errors = [],
  unexpected = [],
  writes = [];
const projection = { revision: 1, status: "CURRENT", asOf: "2026-12-11T03:00:00Z" };
const profile = {
  name: "Journey Learner",
  currentLevel: "Intermediate (B1)",
  examTrack: "Academic",
  targetBand: 7,
  officialScore: null,
  examDate: null,
  timezone: "Asia/Ho_Chi_Minh",
  dailyMinutes: 30,
  interests: [],
  revision: 1,
  onboardingCompletedAt: "2026-12-01T00:00:00Z",
  onboardingSkippedAt: null,
  onboardingStatus: "COMPLETED",
  daysUntilExam: 0,
  examDateStatus: "NOT_BOOKED",
};
let mode = "active";
let assignmentVersion = 1;
let assignmentAttempt = "transfer-3";
let advice;
let release;
const task = (state, n) => ({
  id: `task-${n}`,
  state,
  attemptId: state === "ACTIVE" ? assignmentAttempt : null,
  minutes: 5,
  content: {
    id: `content-${n}`,
    versionId: `version-${n}`,
    title: `Practice step ${n}`,
    type: "TRANSFER",
    skillId: "grammar",
    contentHash: "fixture",
    reasonCode: "INDEPENDENT_TRANSFER_DUE",
    evidenceIds: [],
    repeatedMistake: n === 3,
    continuedFromYesterday: n === 3,
    difficulty: "B1",
  },
});
const makePlan = (minutes) => ({
  id: "journey-plan",
  duration: minutes,
  version: 1,
  studyDate: "2026-12-11",
  timezone: "Asia/Ho_Chi_Minh",
  availability: mode === "empty" ? "NO_ELIGIBLE_REVIEWED_CONTENT" : "AVAILABLE",
  updatedAt: "2026-12-11T03:00:00Z",
  tasks:
    mode === "empty"
      ? []
      : mode === "complete"
        ? [task("COMPLETED", 1), task("COMPLETED", 2)]
        : [task("COMPLETED", 1), task("READY", 2), task("ACTIVE", 3), task("SKIPPED", 4)],
  mission:
    mode === "empty"
      ? undefined
      : mode === "complete"
        ? { nextTaskId: null, plannedMinutes: 10, completedMinutes: 10, skippedTasks: 0 }
        : { nextTaskId: "task-3", plannedMinutes: 15, completedMinutes: 5, skippedTasks: 1 },
  completedTasks: mode === "complete" ? 2 : mode === "empty" ? 0 : 1,
});
await context.route("**/*", async (route) => {
  const request = route.request(),
    url = new URL(request.url());
  if (url.origin !== origin) {
    if (
      ["fonts.googleapis.com", "fonts.gstatic.com"].includes(url.hostname) &&
      route.request().method() === "GET"
    )
      return route.continue();
    return route.abort();
  }
  const json = (body, status = 200) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
  const path = url.pathname.replace("/api/v1", "");
  if (path === "/auth/session") return json({ authenticated: true, subject: "journey-fixture" });
  if (path === "/admin/me/permissions") return json({ detail: "Learner" }, 403);
  if (path === "/profile/study-time") return json({pulseId:crypto.randomUUID()});
  if (path === "/profile/me") return json(profile);
  if (path === "/auth/csrf") return json({ token: "synthetic-csrf", headerName: "X-CSRF-TOKEN" });
  if (path === "/content/items") return json({ items: [] });
  if (path === "/practice/attempts/transfer-3")
    return json({
      id: "transfer-3", state: "SUBMITTED", revision: 1, text: "",
      content: { ...task("ACTIVE", 3).content, questions: [] },
    });
  if (path === "/assessments/by-attempt/transfer-3")
    return json({
      status: "COMPLETED", projectionStatus: "APPLIED",
      feedback: { status: "COMPLETED", coverage: [], findings: [] },
    });
  if (path === "/practice/attempts") return json([]);
  if (path === "/practice/diagnostics") return json(mode === "new" ? [] : [{ state: "SUBMITTED" }]);
  if (path === "/practice/exams") {
    if (mode === "missing-history") return json({ detail: "History unavailable" }, 503);
    if (mode === "all-stages") return json([{ state: "SUBMITTED" }]);
    return json(mode === "timed" ? [{ state: "ACTIVE" }] : []);
  }
  if (mode === "new" && path.startsWith("/profile/plans/today"))
    return json({ duration: 15, tasks: [], availability: "NOT_GENERATED" });
  if (path === "/profile/dashboard") {
    if (mode === "loading") await new Promise((resolve) => (release = resolve));
    if (mode === "error") return json({ detail: "Synthetic learning record unavailable" }, 503);
    return json({
      ...advice,
      scheduledWords: mode === "all-stages" ? 0 : 3,
      coverage: [
        {
          skill: "READING",
          attempts: 2,
          independent: 1,
          latestMisses: 2,
          freshIndependent: 1,
          lastActivity: "2026-12-10T01:00:00Z",
        },
      ],
      activity:
        mode === "missing-history"
          ? undefined
          : ["new", "empty"].includes(mode)
            ? { today: "2026-12-11", currentDays: 0, bestDays: 0, studyDays: 0, recentDates: [] }
            : {
                today: "2026-12-11",
                currentDays: 3,
                bestDays: 5,
                studyDays: 12,
                previousStudyDays: mode === "complete" ? undefined : 2,
                recentDates: ["2026-12-05", "2026-12-08", "2026-12-09", "2026-12-10"],
              },
      roadmap: {
        dailyMinutes: profile.dailyMinutes,
        targetBand: profile.targetBand,
        strategy: "BUILD",
        examDate: "2027-01-01",
        dateStatus: "SCHEDULED",
        focusSkill: ["new", "all-stages"].includes(mode) ? null : "grammar.agreement",
        phases: [
          ...(mode === "new"
            ? [{ stage: "DIAGNOSTIC", start: "2026-12-16", end: "2026-12-16", minutes: 30 }]
            : []),
          { stage: "PRACTICE", start: "2026-12-17", end: "2026-12-24", minutes: 240 },
          { stage: "CHECK", start: "2026-12-25", end: "2026-12-28", minutes: 120 },
          { stage: "TIMED", start: "2026-12-29", end: "2026-12-31", minutes: 90 },
        ],
      },
      practiceSamples:
        mode === "all-stages"
          ? [
              {
                kind: "READING",
                skillId: "reading",
                correct: 3,
                answered: 4,
                questions: 4,
                submittedAt: "2026-12-11T00:00:00Z",
                difficulty: "A2",
              },
            ]
          : [],
      baseline:
        mode === "new" || mode === "assisted"
          ? []
          : [
              {
                kind: "DIAGNOSTIC",
                skillId: "grammar.agreement",
                difficulty: "A2",
                questions: 6,
                answered: 5,
                correct: 4,
                submittedAt: "2026-12-09T00:00:00Z",
              },
            ],
      skills: {
        items: [
          {
            id: "grammar",
            parentId: null,
            label: "Agreement practice",
            objective: "Practice agreement",
            state: "UNASSESSED",
            accuracy: null,
            measurements:
              mode === "all-stages"
                ? [
                    {
                      evidenceCount: 1,
                      accuracy: 0.6,
                      comparisonKey: "Academic|A2|exact-choice-v1",
                    },
                  ]
                : [],
            achievements: ["new", "empty"].includes(mode)
              ? []
              : [
                  {
                    comparisonKey: "Academic|A2|exact-choice-v1",
                    achievedAt: "2026-12-10T03:00:00Z",
                    policyVersion: "fixture",
                  },
                ],
          },
        ],
        projection,
      },
      mistakes: [],
      projection,
      completedTaskCount: ["new", "empty"].includes(mode) ? 0 : 12,
      trend: ["empty", "new", "complete"].includes(mode)
        ? []
        : [
            {
              studyDate: "2026-12-10",
              submittedAttemptCount: 2,
              skillIds: ["reading", "writing.task2"],
            },
            { studyDate: "2026-12-09", submittedAttemptCount: 1 },
            { studyDate: "2026-11-20", submittedAttemptCount: 5, skillIds: ["listening"] },
          ],
    });
  }
  if (path.startsWith("/profile/plans/today") && ["pending", "replanned"].includes(mode)) {
    const pending = mode === "pending";
    return json({
      ...makePlan(Number(url.searchParams.get("minutes"))),
      version: pending ? 2 : 3,
      refreshPending: pending,
      completedTasks: 0,
      tasks: [task("SKIPPED", 1), task("READY", pending ? 2 : 5)],
      mission: {
        nextTaskId: pending ? "task-2" : "task-5",
        plannedMinutes: 5,
        completedMinutes: 0,
        skippedTasks: 1,
      },
    });
  }
  if (path.startsWith("/profile/plans/today") && mode === "plan-loading")
    await new Promise((resolve) => (release = resolve));
  if (path.startsWith("/profile/plans/today") && mode === "plan-error")
    return json({ detail: "Synthetic plan unavailable" }, 503);
  if (path.startsWith("/profile/plans/today"))
    return json(makePlan(Number(url.searchParams.get("minutes"))));
  if (path === "/profile/plans" && request.method() === "POST") {
    writes.push(request.postDataJSON());
    assert.equal(request.headers()["x-csrf-token"], "synthetic-csrf");
    assert.ok(request.headers()["idempotency-key"]);
    return json(makePlan(request.postDataJSON().minutes));
  }
  if (path === "/profile/plans/journey-plan") return json({ ...makePlan(30), version: assignmentVersion });
  if (url.pathname.startsWith("/api/")) {
    const reply = fixture(request, url);
    if (reply) return json(reply.body, reply.status);
    unexpected.push(path);
    return route.abort();
  }
  return route.continue();
});
const page = await context.newPage();
page.setDefaultTimeout(10000);
page.on("pageerror", (e) => errors.push(e.message));
const home = async () => {
  await page.goto(origin + "/#today");
  await page.reload();
  await page.getByRole("heading", { name: "Learning Journey", exact: true }).waitFor();
  assert.equal(await page.locator("#journey-details").isVisible(),false);
  await page.getByRole("button",{name:"View details",exact:true}).click();
};
const loaded = () => page.getByRole("button", { name: "Continue learning" }).waitFor();
try {
  await mkdir(artifacts, { recursive: true });
  mode="complete";
  advice={nextAction:{kind:"REVIEW_WORDS",reasonCode:"WORDS_DUE",dueCount:3},relatedPatterns:[]};
  for (const width of [320,390,767,768,1024,1440]){
    await page.setViewportSize({width,height:1000});
    await home();
    const mission=page.getByRole("region",{name:"Daily mission"});
    await mission.getByText("3 words are due").waitFor();
    assert.equal(await mission.locator("a").getAttribute("href"),"#knowledge-hub?study=due");
    assert.equal(await page.locator(".learning-journey").evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  }
  mode="active";
  await home();
  await page.getByRole("button",{name:"Reload journey"}).waitFor();
  assert.equal(await page.getByRole("button",{name:"Continue learning"}).count(),0);
  advice=undefined;
  for (const width of [320, 390, 768, 1024, 1440, 1680]) {
    await page.setViewportSize({ width, height: 1000 });
    await home();
    await loaded();
    await page.getByText(/30 min a day/).waitFor();
    assert.equal(
      await page.getByRole("button", { name: "30 min", exact: true }).getAttribute("aria-pressed"),
      "true",
    );
    await page.getByRole("heading", { name: "3-day streak" }).waitFor();
    assert.equal(
      await page.getByRole("link", { name: "Review vocabulary", exact: true }).getAttribute("href"),
      "#knowledge-hub?study=due",
    );
    await page.getByText("4 of 7 days studied").waitFor();
    await page.getByText(/2 in the previous 7 days/).waitFor();
    assert.equal(await page.locator(".study-week li").count(), 7);
    assert.equal(await page.locator(".study-week .practiced").count(), 4);
    const detail = page.locator(".study-day-detail");
    assert.match(await detail.innerText(), /10 Dec · 2 attempts[\s\S]*Reading · Writing Task 2/);
    await page.getByRole("button", { name: "View practice for 9 Dec" }).press("Enter");
    assert.equal(await detail.innerText(), "9 Dec · 1 attempt");
    await page.getByRole("button", { name: "View practice for 10 Dec" }).click();
    assert.equal(await page.locator(".study-week button[aria-pressed=true]").count(), 1);
    await page.getByText(/Submit a task today/).waitFor();
    await page.getByText(/Practice focus/).waitFor();
    await page.getByText(/240 min total/).waitFor();
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      `Overflow ${width}`,
    );
    assert.equal(await page.locator(".journey-stage").count(), 4);
    assert.equal(await page.locator(".journey-stage[aria-expanded=true]").count(), 1);
    assert.match(await page.locator(".journey-next").innerText(), /Practice step 3/);
    assert.match(await page.locator(".journey-next").innerText(), /Carried over from yesterday/);
    assert.match(await page.locator(".journey-next").innerText(), /multiple independent attempts/);
    assert.equal(await page.locator(".journey-stage[aria-current=step]").count(), 1);
    assert.equal(await page.locator(".journey-track i").count(), 4);
    assert.match(await page.locator(".journey-next").innerText(), /5 of 15 planned min complete/);
    await page.getByText("1 skipped", { exact: true }).waitFor();
    assert.equal(await page.locator(".journey-step").count(), 4);
    assert.match(await page.locator(".journey-step.is-next").textContent(), /Practice step 3/);
    await page.locator(".journey-milestones li").waitFor({ state: "attached" });
    assert.equal(await page.locator(".journey-milestones li").count(), 1);
    await page.getByRole("heading", { name: "Road to Band 7.0" }).waitFor();
    assert.match(await page.locator(".journey-overview").textContent(), /12 tasks completed/);
    assert.equal(
      await page.locator(".journey-hero").evaluate((el) => getComputedStyle(el).animationName),
      "none",
    );
    if ([390, 1440].includes(width))
      await page.screenshot({ path: resolve(artifacts, `journey-${width}.png`), fullPage: true });
  }
  await page.locator(".journey-activity summary").click();
  await page.locator(".journey-milestones time").waitFor();
  await page.getByRole("button", { name: "Continue learning" }).click();
  await page.waitForURL("**/#learning-session");
  await page.getByRole("button",{name:"Resume attempt"}).waitFor();
  await page.screenshot({path:resolve(artifacts,"session.png"),fullPage:true,animations:"disabled"});
  assert.deepEqual(
    JSON.parse(
      await page.evaluate(() =>
        sessionStorage.getItem("bandup_adaptive_selection:journey-fixture"),
      ),
    ),
    { planId: "journey-plan", taskId: "task-3",version:1,attemptId:"transfer-3",state:"ACTIVE" },
  );
  const resume = page.getByRole("button", { name: "Resume attempt" });
  const back = page.getByRole("button", { name: "Return to assigned lesson" });
  await resume.click();
  await back.waitFor();
  assignmentVersion++;
  await back.click();
  await resume.waitFor();
  await resume.click();
  await back.waitFor();
  assignmentAttempt = "different-attempt";
  await back.click();
  await page.getByText("Check your current assignment in Learning Journey.").waitFor();
  await page.getByText("Supported sub-skill results").waitFor();
  assert.equal(await back.count(), 0);
  assignmentAttempt = "transfer-3";
  assignmentVersion = 1;
  console.log("PASS Refreshed plan version accepted only for the same active attempt");
  await home();
  await loaded();
  await page.getByRole("button", { name: "15 min", exact: true }).click();
  await loaded();
  const generated = page.waitForResponse(
    (r) => new URL(r.url()).pathname === "/api/v1/profile/plans" && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Refresh plan" }).click();
  await generated;
  await page.waitForFunction(() =>
    document.querySelector(".journey-lessons summary").textContent.includes("15 minutes"),
  );
  assert.deepEqual(writes, [{ minutes: 15 }]);
  mode = "pending";
  await home();
  await page.getByText(/Updating upcoming lessons/).waitFor();
  assert.equal(await page.getByRole("button", { name: "Start next lesson" }).count(), 0);
  const writeCount = writes.length;
  mode = "replanned";
  await page.getByText("Your remaining lessons have been updated.").waitFor();
  await page.getByRole("heading", { name: "Practice step 5" }).waitFor();
  assert.equal(writes.length, writeCount);
  mode = "complete";
  await home();
  await page.getByRole("heading", { name: "Today’s plan is complete" }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Continue learning" }).count(), 0);
  await page.getByText("4 of 7 days studied").waitFor();
  assert.equal(await page.getByText(/previous 7 days/).count(), 0);
  assert.equal(await page.locator(".study-week button").count(), 0);
  await page.locator(".journey-lessons summary").click();
  assert.equal(await page.getByRole("button", { name: "View saved lesson" }).count(), 2);
  mode = "new";
  await home();
  await page.getByRole("button", { name: "Open diagnostic" }).waitFor();
  await page.getByRole("heading", { name: "Your first study day" }).waitFor();
  assert.equal(await page.locator(".study-calendar p").count(), 0);
  assert.equal(await page.locator(".journey-activity summary").count(), 0);
  await page.screenshot({ path: resolve(artifacts, "new.png"), fullPage: true });
  await page.getByRole("button", { name: /Build your foundation/ }).click();
  await page.getByRole("button", { name: "Create my plan" }).waitFor();
  for (const title of ["Put your skills", "Practise under exam"]) {
    await page.getByRole("button", { name: new RegExp(title) }).click();
    assert.equal(await page.locator(".journey-stage[aria-expanded=true]").count(), 1);
  }
  mode = "timed";
  await home();
  await page.getByRole("button", { name: "Resume in Exam Center" }).waitFor();
  mode = "assisted";
  await home();
  await loaded();
  await page.getByRole("button", { name: /Find your starting point/ }).click();
  await page.getByText(/No scored diagnostic yet/).waitFor();
  mode = "all-stages";
  await home();
  await page.getByText(/All four milestones reached/).waitFor();
  assert.equal(await page.locator(".stage-marker.done").count(), 4);
  await page
    .getByText(/You missed 2 questions/)
    .first()
    .waitFor();
  assert.equal(
    await page.getByRole("link", { name: "Open Reading Studio" }).first().getAttribute("href"),
    "#reading-studio",
  );
  await page.getByRole("button", { name: /Find your starting point/ }).click();
  await page.getByText("4 of 5 correct").waitFor();
  await page
    .locator(".journey-baseline")
    .getByText(/1 skipped/)
    .waitFor();
  await page.getByText("Practice in all four skills").click();
  await page.getByText(/3 of 4 correct/).waitFor();
  assert.equal(await page.getByText("Feedback only").count(), 2);
  await page.screenshot({ path: resolve(artifacts, "baseline.png"), fullPage: true });
  mode = "missing-history";
  await home();
  await loaded();
  await page.getByRole("button", { name: /Stage 4 · Status unknown/ }).waitFor();
  assert.equal(await page.locator(".journey-track").count(), 0);
  assert.equal(await page.locator(".study-week").count(), 0);
  assert.equal(await page.getByText(/All four milestones reached/).count(), 0);
  mode = "empty";
  await home();
  await page.getByText("No lessons fit this session yet.", { exact: false }).waitFor();
  assert.equal(await page.locator(".journey-step").count(), 0);
  assert.equal(await page.locator(".journey-milestones li").count(), 0);
  mode = "loading";
  await home();
  await loaded();
  assert.ok(await page.getByRole("button", { name: "Refresh plan" }).isEnabled());
  mode = "error";
  release();
  await page
    .getByRole("alert")
    .filter({ hasText: "Synthetic learning record unavailable" })
    .waitFor();
  assert.match(
    await page.locator(".journey-overview").textContent(),
    /Learning record unavailable/,
  );
  await loaded();
  mode = "plan-loading";
  const pending = page.waitForRequest((r) => new URL(r.url()).pathname.endsWith("/plans/today"));
  await page.getByRole("button", { name: "Refresh saved data" }).click();
  await pending;
  const practice = page.locator(".journey-stage").nth(1);
  await page.getByText(/240 min total/).waitFor();
  if ((await practice.getAttribute("aria-expanded")) !== "true") await practice.click();
  await page.getByText("Finding your saved plan…").waitFor();
  await page.locator(".journey-milestones li").waitFor({ state: "attached" });

  assert.ok(await page.getByRole("button", { name: "Create my plan" }).isDisabled());
  mode = "plan-error";
  release();
  await page.getByText("Synthetic plan unavailable").waitFor();
  await page.locator(".journey-milestones li").waitFor({ state: "attached" });
  assert.equal(await page.locator(".journey-step").count(), 0);
  assert.ok(await page.getByRole("button", { name: "Create my plan" }).isDisabled());
  mode = "active";
  await page.getByRole("button", { name: "Refresh saved data" }).click();
  await loaded();
  await page.getByRole("button", { name: "Hide details", exact: true }).click();
  await page.getByRole("link", { name: /Focus areas/ }).click();
  await page.locator("#mistake-evidence mark").waitFor();
  await home();
  await loaded();
  await page.locator(".journey-summary").getByRole("button", { name: "Progress" }).click();
  await page.waitForURL("**/#my-progress");
  await page.getByRole("heading", { name: "My Progress", exact: true }).waitFor();
  await page.getByText("Assessment details", {exact:true}).click();
  await page.getByText("2 assessed · 1 independent").waitFor();
  assert.equal(await page.getByText("No assessed work yet").count(), 3);
  const chart = page.getByRole("region", { name: "Assessment activity" });
  await chart.getByText("Last 7 days · 5 Dec – 11 Dec").waitFor();
  await chart.getByText(/—\s*Assessed attempts in 7 days/).waitFor();
  assert.equal(await chart.locator("ol time").count(), 7);
  assert.equal(await chart.locator("ol button").count(), 2);
  assert.equal(await chart.getByLabel("5 Dec, details unavailable").count(), 1);
  assert.equal(await chart.getByLabel("11 Dec, no assessed attempts").count(), 1);
  await chart.getByText("Reading · Writing Task 2").waitFor();
  await chart.getByRole("button", { name: "9 Dec, 1 attempt" }).press("Enter");
  assert.equal(await chart.getByRole("status").innerText(), "9 Dec · 1 attempt");
  await chart.getByText(/Studied, attempt count unavailable/).waitFor();
  await chart.getByRole("button", { name: "10 Dec, 2 attempts" }).click();
  await chart.getByText("Reading · Writing Task 2").waitFor();
  await chart.getByText("Earlier study days (1)").click();
  await chart.getByText("20 Nov 2026").waitFor();
  await chart.getByText("Listening", { exact: true }).waitFor();
  for (const width of [320, 390, 768, 1024, 1440, 1680]) {
    await page.setViewportSize({ width, height: 1000 });
    assert.ok(
      await chart.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      "Activity overflow " + width,
    );
    if ([390, 1440].includes(width))
      await chart.screenshot({ path: resolve(artifacts, `progress-week-${width}.png`) });
  }
  assert.deepEqual(unexpected, []);
  assert.deepEqual(errors, []);
  console.log(
    "PASS Learning Journey: six responsive widths, real milestones/counts, active-task priority and saved selection, duration/CSRF generation, completion/empty/loading/error/recovery and reduced motion.",
  );
} finally {
  release?.();
  await context.unrouteAll({ behavior: "ignoreErrors" });
  await context.close();
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
