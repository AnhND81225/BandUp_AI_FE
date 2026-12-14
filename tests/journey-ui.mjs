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
    response.writeHead(200, {
      "Content-Type":
        { ".js": "text/javascript", ".css": "text/css", ".html": "text/html" }[extname(path)] ||
        (path === root ? "text/html" : "application/octet-stream"),
    });
    response.end(await readFile(path === root ? resolve(root, "index.html") : path));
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
let release;
const task = (state, n) => ({
  id: `task-${n}`,
  state,
  attemptId: null,
  minutes: 5,
  content: {
    id: `content-${n}`,
    versionId: `version-${n}`,
    title: `Practice step ${n}`,
    type: "TRANSFER",
    skillId: "grammar",
    contentHash: "fixture",
    reasonCode: "REVIEW_DUE",
    evidenceIds: [],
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
  if (path === "/profile/me") return json(profile);
  if (path === "/auth/csrf") return json({ token: "synthetic-csrf", headerName: "X-CSRF-TOKEN" });
  if (path === "/profile/dashboard") {
    if (mode === "loading") await new Promise((resolve) => (release = resolve));
    if (mode === "error") return json({ detail: "Synthetic learning record unavailable" }, 503);
    return json({
      skills: {
        items: [
          {
            id: "grammar",
            parentId: null,
            label: "Agreement practice",
            objective: "Practice agreement",
            state: "UNASSESSED",
            accuracy: null,
            measurements: [],
            achievements:
              mode === "empty"
                ? []
                : [
                    {
                      comparisonKey: "agreement-v1",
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
      completedTaskCount: 12,
      trend: [],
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
  if (path === "/profile/plans/journey-plan") return json(makePlan(30));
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
};
const loaded = () => page.getByRole("button", { name: "Continue learning" }).waitFor();
try {
  await mkdir(artifacts, { recursive: true });
  for (const width of [320, 390, 768, 1024, 1440, 1680]) {
    await page.setViewportSize({ width, height: 1000 });
    await home();
    await loaded();
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      `Overflow ${width}`,
    );
    assert.ok(
      await page.evaluate(() => {
        const overview = document.querySelector(".journey-overview").getBoundingClientRect();
        const hero = document.querySelector(".journey-hero").getBoundingClientRect();
        return overview.bottom <= hero.top;
      }),
      `Overview must precede the hero and learning path at ${width}px`,
    );
    const browse = page.getByRole("button", { name: "Browse reviewed practice" });
    assert.ok(
      await browse.evaluate((button) => {
        const bounds = button.getBoundingClientRect();
        const arrow = button.querySelector("span").getBoundingClientRect();
        return (
          parseFloat(getComputedStyle(button).paddingLeft) >= 12 &&
          bounds.right - arrow.right >= 12 &&
          button.scrollWidth <= button.clientWidth
        );
      }),
      `Browse label and arrow need room at ${width}px`,
    );
    const progress = page.locator(".journey-orbit");
    await progress.waitFor();
    assert.ok(
      await progress.evaluate((el) => {
        const ring = el.querySelector("circle").getBoundingClientRect();
        if (!ring.width) return getComputedStyle(el).display === "flex";
        const count = el.querySelector("strong").getBoundingClientRect();
        const caption = el.querySelector("span").getBoundingClientRect();
        return caption.top > ring.bottom && count.left > ring.left && count.right < ring.right;
      }),
      `Progress label must clear the ring at ${width}px`,
    );
    assert.equal(await page.locator(".journey-step").count(), 4);
    assert.match(await page.locator(".journey-step.is-next").innerText(), /Practice step 3/);
    await page.locator(".journey-milestones li").waitFor();
    assert.equal(await page.locator(".journey-milestones li").count(), 1);
    assert.deepEqual(await page.locator(".today-summary strong").allTextContents(), [
      "7.0",
      "12",
      "0",
    ]);
    assert.equal(
      await page.locator(".journey-hero").evaluate((el) => getComputedStyle(el).animationName),
      "none",
    );
    if ([390, 1440].includes(width))
      await page.screenshot({ path: resolve(artifacts, `journey-${width}.png`), fullPage: true });
  }
  await page.getByRole("button", { name: "Continue learning" }).click();
  await page.waitForURL("**/#learning-session");
  assert.deepEqual(
    JSON.parse(
      await page.evaluate(() =>
        sessionStorage.getItem("bandup_adaptive_selection:journey-fixture"),
      ),
    ),
    { planId: "journey-plan", taskId: "task-3" },
  );
  await home();
  await loaded();
  await page.getByRole("button", { name: "15 min", exact: true }).click();
  await loaded();
  const generated = page.waitForResponse(
    (r) => new URL(r.url()).pathname === "/api/v1/profile/plans" && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Generate / refresh plan" }).click();
  await generated;
  await page.waitForFunction(() =>
    document.querySelector(".journey-section-heading p").textContent.includes("15 minutes"),
  );
  assert.deepEqual(writes, [{ minutes: 15 }]);
  mode = "complete";
  await home();
  await page.getByRole("heading", { name: "Today’s plan is complete" }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Continue learning" }).count(), 0);
  assert.equal(await page.getByRole("button", { name: "View saved lesson" }).count(), 2);
  mode = "empty";
  await home();
  await page.getByText("No reviewed task fits this plan yet.", { exact: false }).waitFor();
  assert.equal(await page.locator(".journey-step").count(), 0);
  await page.getByRole("heading", { name: "No milestones yet" }).waitFor();
  assert.equal(await page.locator(".journey-milestones li").count(), 0);
  assert.equal(await page.locator(".journey-orbit").count(), 0);
  await page.locator(".journey-hero").screenshot({ path: resolve(artifacts, "empty.png") });
  mode = "loading";
  await home();
  await loaded();
  assert.equal(await page.locator(".journey-orbit").count(), 1);
  assert.deepEqual(await page.locator(".today-summary strong").allTextContents(), [
    "7.0",
    "—",
    "—",
  ]);
  assert.ok(await page.getByRole("button", { name: "Generate / refresh plan" }).isEnabled());
  mode = "error";
  release();
  await page
    .getByRole("alert")
    .filter({ hasText: "Synthetic learning record unavailable" })
    .waitFor();
  assert.deepEqual(await page.locator(".today-summary strong").allTextContents(), [
    "7.0",
    "—",
    "—",
  ]);
  await loaded();
  mode = "plan-loading";
  const pending = page.waitForRequest((r) => new URL(r.url()).pathname.endsWith("/plans/today"));
  await page.getByRole("button", { name: "Refresh saved data" }).click();
  await pending;
  await page.getByText("Finding your saved plan…").waitFor();
  await page.locator(".journey-milestones li").waitFor();
  assert.equal(await page.locator(".journey-orbit").count(), 0);
  assert.ok(await page.getByRole("button", { name: "Generate / refresh plan" }).isDisabled());
  mode = "plan-error";
  release();
  await page.getByText("Synthetic plan unavailable").waitFor();
  await page.locator(".journey-milestones li").waitFor();
  assert.equal(await page.locator(".journey-step").count(), 0);
  assert.ok(await page.getByRole("button", { name: "Generate / refresh plan" }).isDisabled());
  mode = "active";
  await page.getByRole("button", { name: "Refresh saved data" }).click();
  await loaded();
  await page.getByRole("button", { name: "Review recorded mistakes" }).click();
  await page.locator("#mistake-evidence mark").waitFor();
  await home();
  await loaded();
  await page.getByRole("button", { name: "Explore your progress" }).click();
  await page.waitForURL("**/#my-progress");
  await page.getByRole("heading", { name: "My Progress", exact: true }).waitFor();
  assert.deepEqual(unexpected, []);
  assert.deepEqual(errors, []);
  console.log(
    "PASS Learning Journey: six responsive widths, real milestones/counts, active-task priority and saved selection, duration/CSRF generation, completion/empty/loading/error/recovery and reduced motion.",
  );
} finally {
  release?.();
  await context.unrouteAll({ behavior: "ignoreErrors" });
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
