// Built application, synthetic API fixtures only. Does not run server.ts or load env files.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { resolve, extname } from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(fileURLToPath(new URL("../dist/", import.meta.url)));
const artifacts = fileURLToPath(new URL("../artifacts/admin-style/", import.meta.url));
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

const { fixture, permissions } = await import("./rounded-ui.mjs");
const context = await browser.newContext({ reducedMotion: "reduce" });
const errors = [],
  unexpected = [];
let denied = false,
  failLookup = false,
  emptyUsage = false,
  malformedUsage = false,
  failSeries = false;
await context.route("**/*", async (route) => {
  const request = route.request(),
    url = new URL(request.url());
  if (url.origin !== origin) return route.abort();
  const json = (body, status = 200) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
  if (url.pathname === "/api/v1/auth/session")
    return json({ authenticated: true, subject: "synthetic-admin" });
  if (url.pathname === "/api/v1/admin/me/permissions")
    return denied
      ? json({ detail: "Denied" }, 403)
      : json({
          roles: ["SECURITY_ADMIN", "KNOWLEDGE_PUBLISHER"],
          permissions: [...permissions, "identity:roles:manage"],
        });
  if (url.pathname === "/api/v1/auth/csrf")
    return json({ token: "synthetic-csrf", headerName: "X-XSRF-TOKEN" });
  if (url.pathname === "/api/v1/admin/identity/users") {
    assert.equal(url.searchParams.get("email"), "test@example.invalid");
    return json(
      { detail: failLookup ? "Synthetic lookup unavailable" : "Synthetic account not found" },
      failLookup ? 503 : 404,
    );
  }
  if (url.pathname === "/api/v1/admin/ai/usage/summary") {
    const saved = fixture(request, url).body;
    return json(
      emptyUsage
        ? saved
        : {
            ...saved,
            requests: 17,
            inputTokens: 12000,
            outputTokens: 3000,
            unknownUsageRequests: 1,
            unknownCostRequests: 2,
            simulatedRequests: 3,
            estimatedCostUsd: 0.0312,
            p95LatencyMs: 420,
            audioRequests: 2,
            audioSeconds: 90,
            unknownAudioRequests: 1,
          },
    );
  }
  if (url.pathname === "/api/v1/admin/ai/usage/timeseries") {
    if (failSeries) return json({ detail: "Synthetic chart unavailable" }, 503);
    const days = [
      url.searchParams.get("from").slice(0, 10),
      url.searchParams.get("to").slice(0, 10),
    ];
    return json(
      emptyUsage
        ? []
        : days.map((day, i) => ({
            day,
            requests: malformedUsage ? -1 : i ? 10 : 7,
            inputTokens: i ? 5000 : 7000,
            outputTokens: 1500,
            unknownUsageRequests: i ? 1 : 0,
            estimatedCostUsd: i ? null : 0.0312,
          })),
    );
  }
  if (url.pathname === "/api/v1/admin/ai/jobs")
    return json([
      { id: "job-a", state: "REVIEW_NEEDED", feature: "AI_TUTOR" },
      { id: "job-b", state: "RUNNING", feature: "AI_TUTOR" },
    ]);
  const reply = fixture(request, url);
  if (reply) return json(reply.body, reply.status || 200);
  if (url.pathname.startsWith("/api/")) {
    unexpected.push(url.pathname);
    return route.abort();
  }
  return route.continue();
});
const page = await context.newPage();
page.setDefaultTimeout(10000);
page.on("pageerror", (error) => errors.push(error.message));
const tabs = [
  "Overview",
  "AI Jobs",
  "Quotas",
  "Errors & Incidents",
  "Privacy Requests",
  "Permissions & RBAC",
  "Content",
];
async function fits() {
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    "Page must not overflow horizontally",
  );
  const clipped = await page.locator("button,a,input,select,textarea").evaluateAll((nodes) =>
    nodes
      .filter((node) => {
        const r = node.getBoundingClientRect();
        return (
          r.width &&
          r.height &&
          getComputedStyle(node).visibility !== "hidden" &&
          (r.left < 0 || r.right > innerWidth + 1)
        );
      })
      .map((node) => node.textContent || node.tagName),
  );
  assert.deepEqual(clipped, [], "Interactive controls stay inside the viewport");
}
try {
  await mkdir(artifacts, { recursive: true });
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto(origin + "/?width=" + width + "#admin");
    await page.getByRole("heading", { name: "Verified access", exact: true }).waitFor();
    assert.ok(
      await page.locator(".admin-skip").evaluate((el) => el.getBoundingClientRect().bottom <= 0),
    );
    const nav = page.getByRole("navigation", { name: "Admin sections" });
    assert.equal(
      await page.locator(".admin-bar").evaluate((el) => getComputedStyle(el).position),
      "fixed",
    );
    await page.getByRole("link", { name: "Return to learning workspace" }).waitFor();
    await page.getByRole("button", { name: "Sign out" }).waitFor();
    for (const tab of tabs) {
      const button = nav.getByRole("button", { name: tab, exact: true });
      await button.click();
      assert.equal(await button.getAttribute("aria-current"), "page");
      await page.locator("#admin-section-title").filter({ hasText: tab }).waitFor();
      assert.equal(
        await button.evaluate((node) => getComputedStyle(node).backgroundColor),
        "rgb(11, 29, 58)",
      );
      if (tab === "AI Jobs") {
        const filter = page.getByLabel("Job status");
        await filter.selectOption("REVIEW_NEEDED");
        await page.getByText("job-a", { exact: true }).waitFor();
        assert.equal(await page.getByText("job-b", { exact: true }).count(), 0);
        await filter.selectOption("");
        await page.getByText("job-b", { exact: true }).waitFor();
      }
      await fits();
      if ([390, 1440].includes(width)) {
        await page.screenshot({
          path: resolve(artifacts, `${tab.split(" ")[0].toLowerCase()}-${width}.png`),
          fullPage: true,
        });
      }
    }
  }
  const nav = page.getByRole("navigation", { name: "Admin sections" });
  await nav.getByRole("button", { name: "Overview", exact: true }).click();
  await page.getByRole("img", { name: /Daily provider calls/ }).waitFor();
  await page.getByLabel("Usage range", { exact: true }).selectOption("7");
  await page.getByRole("img", { name: /Daily provider calls/ }).waitFor();
  await page.getByText("View chart data", { exact: true }).click();
  await page.getByRole("cell", { name: "Unknown", exact: true }).waitFor();
  emptyUsage = true;
  await page.getByRole("button", { name: "Refresh operational data", exact: true }).click();
  await page.getByText("No recorded calls in this range.", { exact: true }).waitFor();
  await page.getByRole("img", { name: "No reported tokens in this range", exact: true }).waitFor();
  emptyUsage = false;
  malformedUsage = true;
  await page.getByRole("button", { name: "Refresh operational data", exact: true }).click();
  await page
    .getByRole("alert")
    .getByText("Usage data could not be verified.", { exact: false })
    .waitFor();
  assert.equal(await page.getByRole("img", { name: /Daily provider calls/ }).count(), 0);
  malformedUsage = false;
  failSeries = true;
  await page.getByRole("button", { name: "Refresh operational data", exact: true }).click();
  await page
    .getByRole("alert")
    .getByText("Synthetic chart unavailable", { exact: false })
    .waitFor();
  failSeries = false;
  await page.getByRole("button", { name: "Refresh operational data", exact: true }).click();
  await page.getByRole("img", { name: /Daily provider calls/ }).waitFor();
  await page
    .getByRole("navigation", { name: "Admin sections" })
    .getByRole("button", { name: "Permissions & RBAC", exact: true })
    .click();
  await page.getByLabel("Account email", { exact: true }).fill("test@example.invalid");
  failLookup = true;
  await page.getByRole("button", { name: "Find account", exact: true }).click();
  await page.getByText("Synthetic lookup unavailable", { exact: false }).waitFor();
  await page.getByText("Verified server permissions", { exact: false }).click();
  await page.getByRole("list", { name: "Verified server permissions" }).waitFor();
  await page.keyboard.press("Control+Home");
  const skip = page.getByRole("link", { name: "Skip to admin content", exact: true });
  await skip.focus();
  assert.ok(await skip.evaluate((el) => el.getBoundingClientRect().top >= 0));
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => document.activeElement.id), "admin-content");
  assert.equal(new URL(page.url()).hash, "#admin");
  denied = true;
  await page.getByRole("button", { name: "Refresh access", exact: true }).click();
  await page
    .getByText("Admin access is not permitted for this account.", { exact: true })
    .waitFor();
  assert.equal(await page.getByLabel("Account email", { exact: true }).count(), 0);
  assert.equal(
    await page
      .getByRole("navigation", { name: "Admin sections" })
      .locator("button:disabled")
      .count(),
    7,
  );
  await fits();
  denied = false;
  await page.getByRole("button", { name: "Refresh access", exact: true }).click();
  await page.getByRole("heading", { name: "Verified access", exact: true }).waitFor();
  await page.getByLabel("Account email", { exact: true }).waitFor();
  assert.deepEqual(errors, []);
  assert.deepEqual(unexpected, []);
  console.log(
    "PASS Admin style: 7 sections at 320/390/768/1440, active state, viewport controls, reduced motion, keyboard skip, denied-access clearing/recovery account lookup failure, populated/empty/unknown/malformed/failed chart states and range switching; synthetic API only.",
  );
} finally {
  await context.unrouteAll({ behavior: "ignoreErrors" });
  await context.close();
  await browser.close();
  server.close();
}
