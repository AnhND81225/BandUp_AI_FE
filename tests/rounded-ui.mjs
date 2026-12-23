import { checkPresentation } from "./presentation-checks.mjs";
import assert from "node:assert/strict";

export const permissions = [
  "admin:access",
  "content:author",
  "content:review",
  "content:publish",
  "ai:usage:read",
  "ai:jobs:operate",
  "ai:budget:manage",
  "incidents:read",
  "incidents:operate",
  "privacy:manage",
];
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const projection = { revision: 1, status: "CURRENT", asOf: null };
const skill = {
  id: "grammar.agreement",
  label: "Subject–verb agreement",
  parentId: null,
  objective: "Match subjects and verbs in a sentence.",
  state: "UNASSESSED",
  accuracy: null,
  measurements: [],
};
const tasks = [1, 2].map((n) => ({
  id: id(n),
  versionId: id(n + 10),
  revision: 1,
  title: `Synthetic Writing Task ${n}`,
  type: `WRITING_TASK_${n}`,
  track: "Academic",
  language: "en",
  skillId: "grammar.agreement",
  objective: "Explain your ideas clearly.",
  prompt: "Synthetic browser fixture. Describe how you would improve access to public libraries.",
  minutes: 20,
  minWords: 50,
  contentHash: "fixture-hash",
  source: { id: id(30), label: "Synthetic fixture", attribution: "Browser verification only" },
}));
let attempt;
let dashboardFailure = false;
let progressFixture = false;
let examMode = "off";
const plan = (minutes) => ({
  duration: minutes,
  version: 1,
  studyDate: "2026-12-09",
  timezone: "Asia/Ho_Chi_Minh",
  availability: "NO_ELIGIBLE_REVIEWED_CONTENT",
  updatedAt: null,
  tasks: [],
  completedTasks: 0,
});
const voice = {
  id: id(70),
  state: "OPEN",
  version: 1,
  context_attempt_id: null,
  cue: {
    title: "A place you enjoy",
    prompt: "Describe a place you enjoy visiting.",
    version: "personal-topic-v1",
    notice: "Synthetic fixture. No provider call.",
  },
  turns: [],
  recordings: [],
  snapshots: [],
};
const reference = {
  id: id(80),
  versionId: id(81),
  title: "Agreement in everyday sentences",
  objective: "Match a verb to its subject.",
  skillId: skill.id,
  track: "Academic",
  language: "en",
  sourceLabel: "Synthetic reference",
  attribution: "Browser fixture only",
};

const review = {
  id: id(91),
  attemptId: id(52),
  submittedRevision: 1,
  revision: 1,
  jobVersion: 7,
  status: "REVIEW_NEEDED",
  errorCode: "AI_EVIDENCE_INVALID",
  feedback: null,
  rubricVersion: "writing-v1",
  scorerVersion: "fixture",
  createdAt: "2026-12-14T10:00:00Z",
};
const queued = { ...review, id: id(92), revision: 2, status: "QUEUED", errorCode: null };
const essay = `Many neighbourhoods has empty lots. Some residents want these spaces to become gardens. I agree that gardens can bring people together, although funding each project will require careful planning.

First, shared gardens give neighbours a reason to meet. A resident who has grown tomatoes for decades can show a beginner how to protect young plants. These small exchanges build trust between people who would otherwise pass each other in the street.

However, land and tools can be expensive. Some projects cost a lot. A council could start with a single plot and lend tools through the local library before committing to a larger programme.

In conclusion, I support community gardens where residents and councils can agree on a practical budget.`;
const completed = {
  ...review,
  id: id(94),
  attemptId: id(54),
  status: "COMPLETED",
  errorCode: null,
  feedbackAvailability: "AVAILABLE",
  feedback: {
    summary:
      "Your position is clear and your example of neighbours sharing gardening skills supports it well. The cost argument needs more detail.",
    nextAction: "Add one concrete cost to the third paragraph and check subject–verb agreement.",
    uncertainty: "A calibrated band estimate is unavailable.",
    scoreEstimate: null,
    criteria: [
      [
        "TASK_RESPONSE",
        "You explain both the social benefits and the cost of a garden. The second argument is less developed.",
        "Give a specific example of a cost and explain how a shared tool library would reduce it.",
      ],
      [
        "COHERENCE_COHESION",
        "The paragraphs have a clear purpose.",
        "Connect the opening of paragraph three to the previous example.",
      ],
      ["LEXICAL_RESOURCE", "The phrase ‘a lot’ is vague.", "Use a specific amount or cost."],
      [
        "GRAMMATICAL_RANGE_ACCURACY",
        "The opening subject is plural.",
        "Match the verb to the plural subject.",
      ],
    ].map(([criterion, why, how]) => ({ criterion, why, how, score: null })),
    findings: [
      [
        "Many neighbourhoods has",
        "Subject–verb agreement",
        "The plural subject needs a plural verb.",
      ],
      [
        "Some projects cost a lot.",
        "Word choice",
        "A specific cost will make your argument more persuasive.",
      ],
    ].map(([quote, category, explanation], index) => ({
      id: id(101 + index),
      suggestion: index ? undefined : "Many neighbourhoods have",
      start: essay.indexOf(quote),
      end: essay.indexOf(quote) + quote.length,
      criterion: index ? "LEXICAL_RESOURCE" : "GRAMMATICAL_RANGE_ACCURACY",
      category,
      quote,
      explanation,
      hint1: "Read the sentence in context.",
      hint2: "Try rewriting it in your own words.",
    })),
    citations: [
      {
        chunkId: id(98),
        label: "Writing criteria",
        quote: "Support each point with relevant details.",
        attribution: "Writing criteria",
      },
    ],
  },
};
const patterns = [
  "task_response",
  "lexical_resource",
  "grammatical_range_accuracy",
  "task_achievement",
].map((patternKey, index) => ({
  id: id(320 + index),
  patternKey,
  skillId: index === 3 ? "writing.task1" : "writing.task2",
  state: "DETECTED",
  attemptCount: 1,
  independentAttemptCount: 0,
  provisionalOccurrences: 1,
  lastSeen: completed.createdAt,
}));
let retries = 0;
let reviewActive = false;
let completedActive = false;
let stepReads = 0;
const submittedCorrections = [];
export function fixture(request, url) {
  const path = url.pathname.replace("/api/v1", ""),
    method = request.method();
  const reply = (body) => ({ body });
  if (["/content/exams", "/practice/exams", "/admin/content/exams"].includes(path))
    return reply([]);
  if (path === "/profile/dashboard" && dashboardFailure)
    return { body: { detail: "Synthetic dashboard unavailable" }, status: 503 };
  if (path === "/profile/dashboard" && progressFixture) {
    const measurement = {
      comparisonKey: "ACADEMIC|MEDIUM|exact-choice-v1",
      state: "MASTERED",
      accuracy: 0.8,
      evidenceCount: 3,
      correctOpportunities: 4,
      totalOpportunities: 5,
      reasonCode: "INDEPENDENT_GATE_MET",
      lastAssessedAt: completed.createdAt,
    };
    const updated = { ...projection, asOf: completed.createdAt };
    return reply({
      skills: {
        items: [
          { ...skill, state: "MASTERED", measurements: [measurement] },
          {
            ...skill,
            id: "grammar.articles",
            label: "Articles",
            objective: "Choose the right article.",
            state: "MULTIPLE_CONTEXTS",
            measurements: [
              { ...measurement, state: "REVIEW_DUE", reasonCode: "EVIDENCE_REVIEW_DUE" },
              {
                ...measurement,
                comparisonKey: "GENERAL|EASY|exact-choice-v1",
                accuracy: null,
                state: "UNASSESSED",
                reasonCode: "NO_VERIFIED_INDEPENDENT_EVIDENCE",
                evidenceCount: 0,
                totalOpportunities: 0,
                correctOpportunities: 0,
                lastAssessedAt: null,
              },
            ],
          },
          {
            ...skill,
            id: "grammar.tense",
            label: "Verb tense",
            objective: "Choose a consistent tense.",
          },
        ],
        projection: updated,
      },
      mistakes: patterns,
      projection: updated,
      completedTaskCount: 12,
      studyTime: [35, 50, 25, 60, 45, 70, 40].map((minutes, index) => ({
        studyDate: "2026-12-" + String(8 + index).padStart(2, "0"),
        seconds: minutes * 60,
      })),
      activity: {
        today: "2026-12-14", currentDays: 7, bestDays: 7, studyDays: 7,
        recentDates: Array.from({ length: 7 }, (_, i) => "2026-12-" + String(14 - i).padStart(2, "0")),
      },
      trend: [4, 2, 5, 1, 3, 2, 1].map((n, i) => ({
        studyDate: "2026-12-" + String(14 - i).padStart(2, "0"),
        submittedAttemptCount: n,
        findingAttemptCount: 1,
        objectiveMeasuredAttemptCount: 1,
      })),
    });
  }
  if (path === "/profile/dashboard")
    return reply({
      skills: { items: [skill], projection },
      mistakes: [],
      projection,
      coverage: [{skill:"READING", attempts:2, independent:1, latestMisses:2, freshIndependent:1}],
      baseline: [],
      completedTaskCount: 0,
      trend: [],
    });
  if(path==="/profile/vocabulary/due")return reply({items:[]});
  if (path === "/profile/skills") return reply({ items: [skill], projection });
  if (path === "/profile/mistakes")
    return reply({
      items: patterns,
      projection: { ...projection, asOf: completed.createdAt },
      trend: [
        {
          studyDate: "2026-12-14",
          submittedAttemptCount: 2,
          findingAttemptCount: 2,
          objectiveMeasuredAttemptCount: 0,
        },
      ],
    });
  const pattern = patterns.find((m) => path === "/profile/mistakes/" + m.id);
  if (pattern)
    return reply({
      ...pattern,
      transfers: [],
      evidence: [
        {
          submittedAt: completed.createdAt,
          provisional: true,
          findingId: id(350),
          evaluationId: completed.id,
          attemptId: completed.attemptId,
          finding:
            pattern === patterns[3]
              ? null
              : pattern === patterns[0]
                ? {
                    quote: "I agree that gardens can bring people together.",
                    explanation: "Explain how shared gardens help neighbours build trust.",
                  }
                : completed.feedback.findings[pattern === patterns[1] ? 1 : 0],
        },
      ],
    });
  if (path.startsWith("/profile/plans/today"))
    return reply(plan(Number(url.searchParams.get("minutes"))));
  if (path === "/profile/plans" && method === "POST") {
    assert.equal(request.headers()["x-csrf-token"], "synthetic-csrf");
    assert.ok(request.headers()["idempotency-key"]);
    return reply(plan(request.postDataJSON().minutes));
  }
  if (path === "/content/skills") return reply([skill]);
  if (path === "/content/items")
    return reply({
      items:
        url.searchParams.get("type") === "DIAGNOSTIC"
          ? []
          : tasks.filter(
              (t) => !url.searchParams.get("type") || t.type === url.searchParams.get("type"),
            ),
      nextCursor: null,
    });
  if (path.startsWith("/content/items/")) return reply(tasks.find((t) => path.endsWith(t.id)));
  if (path === "/content/knowledge") return reply({ items: [reference], nextCursor: null });
  if (path.startsWith("/content/knowledge/"))
    return reply({
      ...reference,
      sourceId: id(82),
      sourceUrl: null,
      chunks: [
        {
          id: id(83),
          section: "Core idea",
          text: "A singular subject normally takes a singular verb.",
        },
      ],
    });
  if (path === "/practice/sessions" && method === "POST") return reply({ id: id(40) });
  if (path === "/practice/attempts" && method === "POST") {
    const body = request.postDataJSON(),
      content = tasks.find((t) => t.id === body.contentId);
    attempt = {
      id: id(content.type.endsWith("1") ? 51 : 52),
      sessionId: body.sessionId,
      state: "DRAFT",
      revision: 1,
      text: "",
      contentId: content.id,
      contentVersionId: content.versionId,
      contentVersion: 1,
      content,
      mode: "GUIDED",
      startedAt: "2026-12-09T00:00:00Z",
      submittedAt: null,
      assessmentStatus: "NOT_SUBMITTED",
      publicationStatus: null,
      previousAttemptId: null,
    };
    return reply(attempt);
  }
  if (examMode !== "off") {
    if (path === "/assessments") {
      if (examMode === "error")
        return { status: 503, body: { detail: "Synthetic history unavailable" } };
      if (examMode === "empty") return reply([]);
      const diagnostic = {
        ...completed,
        id: id(601),
        attemptId: id(602),
        rubricVersion: "exact-choice-v1",
        feedback: null,
      };
      return reply([
        queued,
        { ...completed, feedback: null },
        diagnostic,
        review,
        { ...diagnostic, id: id(603), revision: 2 },
      ]);
    }
    if (path === "/practice/attempts" && url.searchParams.get("limit") === "50")
      return reply([
        {
          id: completed.attemptId,
          title: "Community gardens in urban areas",
          contentType: "WRITING_TASK_2",
        },
        { id: review.attemptId, title: "City transport trends", contentType: "WRITING_TASK_1" },
        { id: id(602), title: "Subject–verb agreement", contentType: "DIAGNOSTIC" },
      ]);
    if (path === "/practice/attempts/" + id(602))
      return reply({
        id: id(602),
        state: "SUBMITTED",
        text: "",
        content: { type: "DIAGNOSTIC", title: "Subject–verb agreement", questions: [] },
      });
    if (path === "/assessments/by-attempt/" + id(602))
      return reply({
        status: "COMPLETED",
        projectionStatus: "CURRENT",
        feedback: { status: "COMPLETED", coverage: [], findings: [] },
      });
    if (path === "/practice/attempts/" + review.attemptId)
      return reply({ id: review.attemptId, state: "SUBMITTED", content: tasks[0], revision: 1 });
  }
  if (path === "/practice/attempts" && url.searchParams.has("writingOnly"))
    return reply(
      tasks.map((task, index) => ({
        id: id(51 + index),
        contentType: task.type,
        title: task.title,
        track: task.track,
        mode: "GUIDED",
        state: index ? "SUBMITTED" : "DRAFT",
        startedAt: "2026-12-09T09:10:00Z",
      })),
    );
  if (path === "/practice/attempts" && url.searchParams.get("limit") === "50") {
    const draft = { state:"DRAFT", track:"Academic", startedAt:"2026-12-09T09:10:00Z" };
    return reply([
      {...draft,id:id(51),contentType:"WRITING_TASK_1",title:"University education online"},
      {...draft,id:id(53),contentType:"WRITING_TASK_2",title:"Older writing draft"},
      {...draft,id:id(54),contentType:"READING",title:"Submitted passage",state:"SUBMITTED"},
      {...draft,id:id(55),contentType:"LISTENING",title:"Research Library Orientation"},
      {...draft,id:id(56),contentType:"READING",title:"Different track",track:"General"},
    ]);
  }
  if (path === "/practice/attempts") return reply([]);
  if (path.startsWith("/practice/attempts/") && path.endsWith("/draft")) {
    const body = request.postDataJSON();
    assert.equal(body.expectedRevision, attempt.revision);
    attempt = { ...attempt, text: body.text, revision: attempt.revision + 1 };
    return reply(attempt);
  }
  if (path === "/practice/attempts/" + id(52) && reviewActive)
    return reply({ id: id(52), state: "SUBMITTED", revision: 1, content: tasks[1] });
  if (path === "/practice/attempts/" + completed.attemptId)
    return reply({
      id: completed.attemptId,
      sessionId: id(96),
      state: "SUBMITTED",
      revision: 1,
      content: tasks[1],
      text: essay,
    });
  if (path === "/practice/sessions/" + id(96) + "/steps") {
    stepReads++;
    return reply(submittedCorrections);
  }
  if (
    path === "/practice/sessions/" + id(96) + "/steps/" + id(101) + "/check" &&
    method === "POST"
  ) {
    const body = request.postDataJSON();
    assert.equal(body.assessmentId, completed.id);
    assert.equal(body.findingId, id(101));
    assert.ok(request.headers()["idempotency-key"]);
    const queued = { id: id(201), state: "QUEUED" };
    submittedCorrections.unshift({ ...body, ...queued });
    return { status: 202, body: queued };
  }
  if (path === "/practice/step-checks/" + id(201)) {
    return reply({
      id: id(201),
      state: "COMPLETED",
      revision: submittedCorrections[0].revision,
      job: { result: { passed: true, reply: "Test result." } },
    });
  }
  if (path === "/assessments/" + completed.id) return reply(completed);
  if (path === "/assessments" && completedActive) return reply([completed]);
  if (path.startsWith("/practice/attempts/")) return reply(attempt);
  if (path === "/assessments" && reviewActive) return reply(retries ? [queued, review] : [review]);
  if (path === "/assessments/" + review.id) return reply(review);
  if (path === "/assessments/" + queued.id) return reply(queued);
  if (path === "/assessments/" + review.id + "/retry" && method === "POST") {
    assert.equal(request.postDataJSON().expectedVersion, 7);
    retries++;
    return reply({ id: queued.id, jobId: id(93), status: "QUEUED" });
  }
  if (path === "/practice/speaking/voice-sessions") return reply([voice]);
  if (path.startsWith("/practice/speaking/voice-sessions/")) return reply(voice);
  if (
    path === "/practice/speaking/sessions" ||
    path === "/ai/coach/threads" ||
    path === "/assessments"
  )
    return reply([]);
  if (path === "/ai/speech/capabilities") return reply({ configured: false });
  if (path === "/admin/ai/usage/summary")
    return reply({
      requests: 0,
      audioRequests: 0,
      audioSeconds: null,
      unknownAudioRequests: 0,
      inputTokens: 0,
      outputTokens: 0,
      unknownUsageRequests: 0,
      simulatedRequests: 0,
      unknownCostRequests: 0,
      estimatedCostUsd: null,
      p95LatencyMs: null,
      asOf: "2026-12-09T00:00:00Z",
    });
  if (path === "/admin/content/rag")
    return reply({
      control: { active_policy: "exact-v1", version: 1 },
      model: "fixture",
      dimension: 1536,
      indexes: [],
      retrieval: { requests: 0, noContext: 0, p95Ms: null },
      reviewedCases: 0,
      productionQualityGate: "NOT_REVIEWED",
      recentTraces: [],
    });
  if (path === "/admin/content/rag/metrics")
    return reply({
      retrieval: { requests: 0, noContext: 0, p95Ms: null, window: "24h" },
      reports: [],
    });
  if (path === "/admin/incidents") return reply({ items: [], nextCursor: null });
  if (path.startsWith("/admin/") && method === "GET") return reply([]);
}

export async function checkRoundedUi({ page, origin, artifacts, setIdentity }) {
  const screens = [
    ["today", "Learning Journey"],
    ["onboarding", "What band are you aiming for?"],
    ["diagnostic", "Diagnostic & Transfer"],
    ["learning-hub", "Learning Hub"],
    ["ai-studio", "AI Studio"],
    ["writing-studio", "Writing Studio"],
    ["writing-task1", "Writing Studio"],
    ["speaking-studio", "Speaking Studio"],
    ["reading-studio", "Reading Studio"],
    ["listening-studio", "Listening Studio"],
    ["mistake-dna", "Mistake DNA"],
    ["my-progress", "My Progress"],
    ["knowledge-hub", "Knowledge Hub"],
    ["exam-center", "Exam Center"],
    ["learning-session", "Learning Session"],
    ["assessment", "Assessment & Feedback"],
    ["settings", "Profile & Study Settings"],
    ["admin", "Admin Console"],
  ];
  setIdentity(true, permissions);
  for (const width of [1680, 1280, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 1050 });
    for (const [route] of screens) {
      examMode = route === "exam-center" ? "populated" : "off";
      progressFixture = route === "my-progress";
      stepReads = 0;
      completedActive = route === "assessment";
      const query =
        route === "assessment"
          ? "?attempt=" + completed.attemptId + "&evaluation=" + completed.id
          : route.startsWith("writing-")
            ? `?content=${tasks[route === "writing-task1" ? 0 : 1].id}&version=${tasks[route === "writing-task1" ? 0 : 1].versionId}`
            : "";
      await page.goto(`${origin}/#${route}${query}`);
      if (route.startsWith("writing-")) await page.locator("#essay-editor").waitFor();
      if (route === "learning-session") {
        await page.getByRole("heading",{name:"Assigned lesson"}).waitFor();
        assert.equal(await page.locator(".assessment-page").count(),0);
      }
      if (route === "writing-studio" && width === 1680) {
        const modes = page.getByRole("group",{name:"Writing mode"});
        const feedback = modes.getByRole("button",{name:"Feedback"});
        await feedback.click();
        await page.getByText(/Submit your response to get feedback/).waitFor();
        assert.equal(await modes.getByRole("button",{name:"Draft"}).getAttribute("aria-pressed"),"true");
        await feedback.click();
        const timer = page.getByRole("timer", { name: "Writing practice timer" });
        assert.equal(await timer.textContent(), "20:00");
        const toggle = page.getByRole("button", { name: "Toggle timer" });
        await toggle.click();
        assert.equal(await toggle.getAttribute("aria-pressed"), "true");
        await page.getByRole("button", { name: "Reset timer" }).click();
        assert.equal(await toggle.getAttribute("aria-pressed"), "false");
        assert.equal(await timer.textContent(), "20:00");
      }
      await page.locator("h1").first().waitFor();
      assert.ok(
        await page
          .locator("h1")
          .first()
          .evaluate((el) => getComputedStyle(el).fontFamily.includes("Plus Jakarta Sans")),
        `Heading font on ${route}`,
      );
      assert.ok(
        await page
          .locator("body")
          .evaluate((el) => getComputedStyle(el).fontFamily.includes("Plus Jakarta Sans")),
        `Body font on ${route}`,
      );
      if (route === "my-progress") {
        await page.getByText("Assessment activity", { exact: true }).waitFor();
        await page.getByText(/18\s*Assessed attempts in 7 days/).waitFor();
        assert.deepEqual(
          await page.locator('[aria-label="Progress summary"] strong').allTextContents(),
          ["12", "1", "1"],
        );
        assert.equal(await page.getByRole("meter").count(), 2);
        assert.equal(await page.locator(".study-time-days li").count(), 7);
        assert.equal(await page.getByText("5 h 25 min", {exact:true}).count(), 1);
        assert.equal(await page.locator('[aria-label="Assessed attempts by date"] time').first().getAttribute("datetime"), "2026-12-08");
        assert.doesNotMatch(
          await page.locator("body").innerText(),
          /exact-choice-v1|EVIDENCE_REVIEW_DUE|writing\.task2/,
        );
      }
      if (route.startsWith("writing-")) await page.locator("#essay-editor").waitFor();
      if (route === "speaking-studio") {
        const timer=page.locator(".speaking-timer");
        assert.equal(await timer.locator("button[aria-pressed]").count(),3);
        await timer.getByRole("button",{name:"Start timer"}).click();
        await timer.getByRole("button",{name:"Stop timer"}).click();
        await timer.getByRole("button",{name:"Try again"}).click();
        await timer.getByRole("button",{name:/Part 3/}).click();
        await timer.getByRole("button",{name:"Show sample opener"}).click();
        await timer.getByText(/While digital reading/).waitFor();
        await timer.getByRole("button",{name:/Part 2/}).click();
      }
      await page.waitForTimeout(60);
      const overflow = await page.evaluate(() => ({
        width: innerWidth,
        scroll: document.documentElement.scrollWidth,
        elements: [...document.querySelectorAll("body *")]
          .filter((e) => e.getBoundingClientRect().right > innerWidth + 1)
          .slice(0, 8)
          .map((e) => [e.tagName, e.className]),
      }));
      assert.ok(overflow.scroll <= width + 1, `${route} ${width}px: ${JSON.stringify(overflow)}`);
      if (route === "mistake-dna") {
        const panel = page.locator("#mistake-evidence");
        const skillFilter = page.getByRole("combobox", { name: "Skill", exact: true });
        await panel.getByText("I agree that gardens can bring people together.").waitFor();
        await page.getByRole("button", { name: /Lexical resource/ }).click();
        await panel.getByText("Some projects cost a lot.").waitFor();
        await skillFilter.selectOption("writing.task1");
        await panel.getByText(/could not be verified/).waitFor();
        assert.equal(await panel.locator("mark").count(), 0);
        await skillFilter.selectOption("all");
        await panel.getByText("I agree that gardens can bring people together.").waitFor();
        assert.doesNotMatch(
          await page.locator("body").innerText(),
          /writing\.task2|attempt\(s\)|unclassified/,
        );
        await page.evaluate(() => scrollTo(0, 0));
      }
      if (route === "assessment") {
        await page.locator(".review-essay").waitFor();
        await page.getByRole("heading",{name:"Annotated essay"}).waitFor();
        const historyWidth = await page.getByLabel("Assessment history", {exact:true}).evaluate(el=>el.clientWidth);
        assert.ok(historyWidth >= 220, "Keep the selected assessment readable at " + width);
        assert.equal(await page.locator(".writing-modes [aria-pressed=true]").textContent(),"Feedback");
        assert.equal(await page.locator(".review-list button").count(),2);
        await page.getByRole("button",{name:"Apply fix",exact:true}).click();
        assert.equal(await page.locator(".review-essay p").textContent(),essay.replace("Many neighbourhoods has","Many neighbourhoods have"));
        await page.getByRole("button",{name:"Undo",exact:true}).click();
        await page.getByRole("button",{name:"Practise your own correction"}).click();
        await page.locator(".review-list button").last().click();
        await page.getByText("Comment 2 of 2").waitFor();
        await page.getByRole("button", { name: "Previous comment" }).click();
        assert.equal(await page.locator(".review-essay p").textContent(), essay);
        assert.equal(await page.locator(".review-finding:visible").count(), 1);
        assert.ok(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        );
        assert.ok(
          await page
            .locator(".review-essay")
            .evaluate((e) => e.clientHeight - e.querySelector("p").offsetHeight < 130),
        );
        await page.getByRole("button", { name: "Lexical resource", exact: true }).click();
        await page.getByText("Use a specific amount or cost.").waitFor();
        await page.getByRole("button", { name: "Comment 2 · Word choice" }).click();
        await page.getByText("Comment 2 of 2").waitFor();
        await page.getByRole("button", { name: "Previous comment" }).click();
        assert.equal(stepReads, 1);
        await page.getByRole("button", { name: "Task response", exact: true }).click();
        if (width === 390) {
          const correction = page.locator(".review-finding:visible textarea");
          await correction.fill("Many neighbourhoods have");
          await page.locator(".essay-highlight").last().press("Enter");
          await page.getByText("Comment 2 of 2").waitFor();
          assert.equal(await correction.inputValue(), "");
          await page.getByRole("button", { name: "Show in essay" }).click();
          assert.ok(
            await page
              .locator(".essay-highlight")
              .last()
              .evaluate((e) => e === document.activeElement),
          );
          await page.getByRole("button", { name: "Previous comment" }).click();
          assert.equal(await correction.inputValue(), "Many neighbourhoods have");
          await page.locator(".review-sources summary").click();
          await page.getByText("Support each point with relevant details.").waitFor();
          await page.locator(".review-sources summary").click();
        }
        await page.getByRole("button", { name: "Practise your own correction" }).click();
        await page.evaluate(() => scrollTo(0, 0));
      }
      if (route === "today") {
        const list = page.locator(".today-recommendations");
        await list.locator('a[href="#listening-studio?attempt=' + id(55) + '"]').waitFor();
        assert.deepEqual(await list.locator("li a").evaluateAll(nodes => nodes.map(a=>a.getAttribute("href"))), [
          "#writing-task1?attempt="+id(51), "#reading-studio", "#listening-studio?attempt="+id(55)
        ]);
        assert.equal(await list.getByRole("link",{name:"Explore all practice"}).getAttribute("href"),"#learning-hub");
        await page.locator(".study-mission .home-model").waitFor();
      }
      if (route === "learning-hub") {
        const filters = page.getByRole("group", { name: "Filter by skill" });
        await page.getByRole("button", { name: "Open Reading", exact: true }).waitFor();
        assert.equal(await page.locator("#writing-library, .hub-task").count(), 0);
        assert.equal(await page.getByRole("link", {name:"Resume draft"}).count(), 0);
        await filters.getByRole("button", { name: "Writing", exact: true }).click();
        await page.locator("#writing-library").waitFor();
        assert.equal(await page.getByRole("button", { name: "Open Speaking", exact: true }).count(),0);
        const draft = page.getByRole("link", { name: "Resume draft" });
        for (const [task, color] of [
          ["WRITING_TASK_1", "rgb(255, 255, 255)"],
          ["WRITING_TASK_2", "rgb(255, 255, 255)"],
        ]) {
          assert.equal(
            await page
              .locator(`.practice-card[data-task="${task}"]`)
              .first()
              .evaluate((e) => getComputedStyle(e).backgroundColor),
            color,
          );
        }
        if (width === 1680) {
          await page.mouse.move(0, 0);
          const dot = draft.locator(".action-pill-dot");
          assert.equal(
            await draft.evaluate((e) => getComputedStyle(e).backgroundColor),
            "rgb(11, 29, 58)",
          );
          assert.equal(
            await dot.evaluate((e) => getComputedStyle(e).backgroundColor),
            "rgb(47, 224, 208)",
          );
          await draft.hover();
          await page.waitForFunction(
            () =>
              document.querySelector("a.action-pill-btn:hover .action-pill-dot")?.offsetWidth ===
              32,
          );
          await page.mouse.move(0, 0);
          await page.emulateMedia({ reducedMotion: "reduce" });
          assert.equal(await dot.evaluate((e) => getComputedStyle(e).transitionDuration), "0s");
          await page.emulateMedia({ reducedMotion: null });
          await page.evaluate(() => scrollTo(0, 0));
        }
        assert.equal(await draft.getAttribute("href"), "#writing-task1?attempt=" + id(51));
        assert.equal(
          await page.getByRole("link", { name: "View saved feedback" }).getAttribute("href"),
          "#assessment?attempt=" + id(52),
        );
        await page.getByRole("heading", { name: "Writing tasks" }).waitFor();
        await filters.getByRole("button", { name: "All", exact: true }).click();
        await page.getByRole("button", { name: "Open Speaking", exact: true }).waitFor();
        assert.equal(await draft.count(), 0);
      }
      if (route === "diagnostic") {
        await page.getByText("No diagnostic available yet").waitFor();
        assert.equal(await page.getByLabel("Diagnostic history").count(), 0);
      }
      if (route === "exam-center") {
        await page.locator("summary").filter({hasText:"Assessment history"}).click();
        const history = page.getByRole("region", { name: "Recent assessments" });
        await history.getByText("Community gardens in urban areas").waitFor();
        assert.equal(await history.locator("article").count(), 4);
        await history.getByRole("button", { name: "Writing", exact: true }).click();
        assert.equal(await history.locator("article").count(), 3);
        await history.getByLabel("Assessment status").selectOption("QUEUED");
        assert.equal(await history.locator("article").count(), 1);
        await history.getByRole("button", { name: "Diagnostic & Transfer" }).click();
        await history.getByRole("button", { name: "Clear filters" }).click();
        assert.equal(await history.locator("article").count(), 4);
        await page.evaluate(() => scrollTo(0, 0));
        assert.equal(await page.getByText(/M10/).count(), 0);
      }
      await checkPresentation(page);
      const clipped = await page.evaluate(() => {
        const frame = document.querySelector("#root").getBoundingClientRect();
        return [...document.querySelectorAll("button, input, select, textarea")]
          .filter((element) => {
            if (
              !element.getClientRects().length ||
              element.closest(".overflow-x-auto, .overflow-auto")
            )
              return false;
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && (rect.left < frame.left - 1 || rect.right > frame.right + 1);
          })
          .map((element) => [element.tagName, element.id, element.textContent?.slice(0, 60)]);
      });
      assert.deepEqual(clipped, [], `${route} ${width}px clips an interactive control`);
      const shapes = await page
        .locator(".ui-button, .action-pill-btn, .settings-button, .ui-control, .ui-surface")
        .evaluateAll((elements) =>
          elements.map((e) => [
            e.matches(".skill-options a.ui-button") ? "shortcut" : e.matches(
              ".ui-button, .action-pill-btn, .settings-button, .knowledge-filters .ui-control",
            )
              ? "button"
              : e.classList.contains("ui-control")
                ? "control"
                : "surface",
            parseFloat(getComputedStyle(e).borderTopLeftRadius),
          ]),
        );
      for (const [kind, radius] of shapes)
        assert.ok(
          kind === "shortcut" ? radius === 20 : kind === "surface"
            ? radius >= 24 && radius <= 28
            : kind === "button"
              ? radius === 999
              : radius >= 10 && radius <= (route === "settings" ? 16 : 12),
          `${route}: ${kind} radius ${radius}`,
        );
      // settings-ui captures Settings after revealing every section on scroll.
      if (route !== "settings" && [1680, 390].includes(width)) {
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(700);
        await page.screenshot({ path: `${artifacts}/${route}-${width}.png`, fullPage: true });
      }
    }
    console.log(`PASS Redesigned presentation on all 18 routes at ${width}px`);
  }

  examMode = "error";
  await page.goto(origin + "/#exam-center");
  await page.locator("summary").filter({hasText:"Assessment history"}).click();
  await page.getByRole("alert").filter({ hasText: "Synthetic history unavailable" }).waitFor();
  examMode = "empty";
  await page.getByRole("button", { name: "Refresh history" }).click();
  await page.getByText("No assessments yet").waitFor();
  examMode = "populated";
  await page.getByRole("button", { name: "Refresh history" }).click();
  await page
    .locator("article")
    .filter({ hasText: "Revision 1" })
    .filter({ hasText: "Needs review" })
    .getByRole("button", { name: "View status" })
    .click();
  await page.waitForURL("**/#assessment?attempt=" + review.attemptId + "&evaluation=" + review.id);
  await page.getByRole("heading", { name: "Assessment & Feedback" }).waitFor();
  await page.goto(origin + "/#exam-center");
  await page.locator("summary").filter({hasText:"Assessment history"}).click();
  await page.getByRole("button", { name: "View results" }).click();
  await page.getByRole("heading", { name: "Subject–verb agreement" }).waitFor();
  examMode = "off";
  console.log(
    "PASS Exam Center history recovery, exact Writing revision and diagnostic destination",
  );
  progressFixture = false;
  dashboardFailure = true;
  await page.goto(origin + "/#my-progress");
  await page.getByRole("alert").filter({ hasText: "Synthetic dashboard unavailable" }).waitFor();
  assert.equal(await page.locator('[aria-label="Progress summary"]').count(), 0);
  dashboardFailure = false;
  await page.getByRole("button", { name: "Refresh", exact: true }).click();
  await page.getByText("Your first assessed task will appear here.").waitFor();
  await page.getByRole("button", { name: /Open Mistake DNA/ }).click();
  await page.locator("#mistake-evidence mark").waitFor();
  await page.goto(origin + "/#my-progress");
  await page.getByRole("button", { name: "Take a diagnostic" }).click();
  await page.getByRole("heading", { name: "Diagnostic & Transfer" }).waitFor();
  console.log("PASS My Progress failed load, retry, empty activity and Mistake DNA navigation");
  completedActive = true;
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(
    origin + "/#assessment?attempt=" + completed.attemptId + "&evaluation=" + completed.id,
  );
  await page.getByRole("button",{name:"Practise your own correction"}).click();
  const input = page.getByRole("textbox", { name: "Your correction" });
  const accepted = page.getByText(/Correction accepted for this finding/);
  const changed = page.getByText(/Draft changed/);
  await input.fill("Many neighbourhoods have");
  await page.getByRole("button", { name: "Check my correction" }).click();
  await page.getByRole("button", { name: "Check correction status" }).click();
  await accepted.waitFor();
  await input.fill("Many neighbourhoods is");
  await changed.waitFor();
  assert.equal(await accepted.count(), 0);
  await page.reload();
  await page.getByRole("button",{name:"Practise your own correction"}).click();
  await changed.waitFor();
  assert.equal(await input.inputValue(), "Many neighbourhoods is");
  assert.equal(await accepted.count(), 0);
  await input.fill("Many neighbourhoods have");
  await accepted.waitFor();
  assert.equal(submittedCorrections.length, 1);
  console.log(
    "PASS Correction result follows only the exact submitted text across edits and reload",
  );
  completedActive = false;
  reviewActive = true;
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(origin + "/#assessment?attempt=" + review.attemptId + "&evaluation=" + review.id);
  await page.getByText(/We couldn’t verify the AI/).waitFor();
  await page.locator(".ui-status").filter({ hasText: "Needs review" }).waitFor();
  assert.doesNotMatch(
    await page.locator("main").innerText(),
    /review_needed|AI_EVIDENCE_INVALID|quota/i,
  );
  assert.equal(retries, 0);
  await page.screenshot({
    path: artifacts + "/assessment-review-390.png",
    fullPage: true,
    animations: "disabled",
  });
  await page.getByRole("button", { name: "Request assessment retry" }).click();
  await page.waitForURL("**/*" + queued.id);
  await page.locator(".ui-status").filter({ hasText: "Queued" }).waitFor();
  assert.equal(retries, 1);
  reviewActive = false;
  console.log("PASS Evidence review shows safe text and follows the new retry evaluation");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(origin + "/#today");
  await page.getByRole("button", { name: "Open navigation menu" }).click();
  const dialog = page.getByRole("dialog", { name: "Navigation menu" });
  await dialog.waitFor();
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.equal(
    await page
      .getByRole("button", { name: "Open navigation menu" })
      .evaluate((e) => e === document.activeElement),
    true,
  );
  await page.getByRole("button", { name: "AI Coach", exact: true }).click();
  await page.getByRole("dialog", { name: "AI Coach" }).waitFor();
  await page.keyboard.press("Escape");
  console.log("PASS Rounded mobile drawers preserve Escape and focus return");

  await page.goto(origin + "/#knowledge-hub");
  await page.getByRole("button", { name: reference.title, exact: true }).click();
  await page
    .getByRole("region", { name: "Knowledge reference" })
    .getByText("Core idea", { exact: true })
    .waitFor();
  await page.getByRole("button", { name: "Close reference" }).click();
  await checkSpeaking(page, origin);
  console.log("PASS Knowledge detail and Speaking consent gate survive styling");

  for (const width of [1680, 390, 320]) {
    await page.setViewportSize({ width, height: 1050 });
    await page.goto(origin + "/#admin");
    const navigation = page.getByRole("navigation", { name: "Admin sections" });
    await navigation.waitFor();
    for (const tab of [
      "Overview",
      "AI Jobs",
      "Quotas",
      "Errors & Incidents",
      "Privacy Requests",
      "Content",
      "Permissions & RBAC",
    ]) {
      await navigation.getByRole("button", { name: tab, exact: true }).click();
      await page.waitForTimeout(100);
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        `Admin ${tab} at ${width}px overflows`,
      );
    }
  }
  console.log("PASS All 7 Admin tabs at desktop and mobile widths");
  await page.setViewportSize({ width: 1680, height: 1050 });
  await page.goto(origin + "/#today");
  const showDetails = page.getByRole("button", { name: "View details", exact: true });
  await showDetails.click();
  await page.getByRole("button", { name: "Close journey details" }).click();
  assert.equal(await page.locator(".journey-road").isVisible(), false);
  await showDetails.click();
  const overview = page.getByRole("region", { name: "Study overview" });
  await overview.waitFor();
  await page.getByRole("heading", { name: "Road to Band 7.5" }).waitFor();
  await overview.locator("summary").first().click();
  await overview.getByText(/0 tasks completed · 0 skills tracked/).waitFor();
  await page.getByRole("button", { name: /Build your foundation/ }).click();
  const primary = page.getByRole("navigation", { name: "Primary navigation" });
  await primary.getByRole("button", { name: "Today" }).waitFor();
  await page.getByRole("button", { name: "Open navigation menu" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "AI Studio" }).waitFor();
  await page.getByRole("button", { name: "Close navigation menu" }).click();
  await page.getByRole("button", { name: "Show AI Coach", exact: true }).click();
  await page.getByRole("button", { name: "Collapse AI Coach panel", exact: true }).click();
  assert.equal(await page.getByRole("complementary", { name: "Contextual AI Coach" }).count(), 0);
  await page.getByRole("button", { name: "Show AI Coach", exact: true }).click();
  await page.getByRole("complementary", { name: "Contextual AI Coach" }).waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "5 min", exact: true }).click();
  await page.getByRole("button", { name: "Check again", exact: true }).click();
  await page.getByRole("button", { name: "Check again", exact: true }).waitFor();
  await page.getByRole("button", { name: "Browse reviewed knowledge", exact: true }).click();
  await page.getByRole("heading", { name: "Knowledge Hub", exact: true }).waitFor();
  await page.getByRole("button", { name: "Open profile settings", exact: true }).click();
  await page.getByRole("heading", { name: "Profile & Study Settings" }).waitFor();
  dashboardFailure = true;
  await page.goto(origin + "/#today");
  await page.reload();
  await page.getByRole("alert").filter({ hasText: "Synthetic dashboard unavailable" }).waitFor();
  await showDetails.click();
  assert.match(await overview.textContent(), /Learning record unavailable/);
  dashboardFailure = false;
  console.log("PASS Real-data summary/unknown state, plan generation and new navigation shortcuts");
  setIdentity(true, null);
  await page.goto(origin + "/#admin");
  await page.reload();
  await page.getByRole("status").filter({ hasText: "Admin access is not permitted" }).waitFor();
  setIdentity(false, null);
  await page.goto(origin + "/#today");
  await page.reload();
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await page.getByRole("button", { name: "Sign in" }).waitFor();
  await page.screenshot({ path: `${artifacts}/sign-in-320.png` });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  console.log("PASS Unauthorized Admin and signed-out screens remain truthful and styled");
}

export async function checkSpeaking(page, origin) {
  await page.goto(origin + "/#speaking-studio");
  await page.locator(".speaking-recordings summary").first().click();
  const record = page.getByRole("button", { name: "Record a turn", exact: true });
  await record.waitFor();
  assert.equal(await record.isDisabled(), true);
  await page.locator("input[type=checkbox]").check();
  assert.equal(await record.isEnabled(), true);
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException("Denied", "NotAllowedError");
    };
  });
  await record.click();
  await page.getByRole("alert").filter({ hasText: "Microphone permission was denied" }).waitFor();
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const context = new AudioContext();
      const tone = context.createOscillator();
      const output = context.createMediaStreamDestination();
      tone.connect(output);
      tone.start();
      window.syntheticTrack = output.stream.getAudioTracks()[0];
      window.syntheticAudio = context;
      return output.stream;
    };
  });
  await record.click();
  await page.locator(".recording-status meter").waitFor();
  await page.waitForFunction(
    () => document.querySelector(".voice-clock strong")?.textContent === "00:02",
  );
  await page.getByRole("button", { name: "Stop recording" }).click();
  await page.getByLabel("Unsaved recording preview").waitFor();
  await page.waitForFunction(
    () => document.querySelector("audio[aria-label='Unsaved recording preview']")?.duration >= 1,
  );
  assert.equal(await page.evaluate(() => window.syntheticTrack.readyState), "ended");
  await page.evaluate(() => window.syntheticAudio.close());
  assert.ok(await page.locator("#voice-session").isDisabled());
  await page.getByRole("button", { name: "Discard recording" }).click();
  await page.locator("#voice-session").selectOption("");
  await page.locator("#voice-topic").waitFor();
  await page.locator("#voice-session").selectOption(voice.id);
  await record.waitFor();
  assert.ok(await record.isDisabled());
  console.log(
    "PASS Denied permission, synthetic recording, preview, track cleanup and consent reset",
  );

  const mediaId = id(71);
  voice.recordings.push({ id: mediaId, state: "READY" });
  await page.route(origin + "/api/v1/practice/media/" + mediaId, (route) =>
    route.fulfill({
      json: {
        id: mediaId,
        session_id: voice.id,
        state: "READY",
        bytes: 64044,
        sha256: "a".repeat(64),
        duration_seconds: 2,
      },
    }),
  );
  await page.route(origin + "/api/v1/ai/speech/jobs/" + mediaId, (route) =>
    route.fulfill({
      json: {
        id: mediaId,
        state: "COMPLETED",
        version: 1,
        attempts: 1,
        result: {
          transcript: "I enjoys reading.",
          providerMode: "SIMULATED",
          words: [],
          durationSeconds: 2,
          wordsPerMinute: 90,
          confidence: 0.9,
        },
      },
    }),
  );
  const refresh = page.getByRole("button", { name: "Refresh saved voice state" });
  await refresh.click();
  await page.getByRole("button", { name: /Open recording 1/ }).click();
  const draft = page.locator("#voice-transcript");
  await draft.fill("I enjoy reading.");
  await refresh.click();
  await page.waitForFunction(() => !document.querySelector("#voice-session").disabled);
  assert.equal(await draft.inputValue(), "I enjoy reading.");
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.locator("#voice-session").selectOption("");
  assert.equal(await draft.inputValue(), "I enjoy reading.");
  voice.recordings.length = 0;
  console.log("PASS Refresh and cancelled navigation preserve the unconfirmed transcript");
}
