// Browser regression against the built FE with synthetic HTTP fixtures only.
// Uses the existing BE browser harness's Playwright via BANDUP_PLAYWRIGHT_MODULE.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { resolve, extname } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../dist/", import.meta.url));
const artifacts = fileURLToPath(new URL("../artifacts/settings/", import.meta.url));
const { chromium } = await import(process.env.BANDUP_PLAYWRIGHT_MODULE || "playwright");
const server = createServer(async (request, response) => {
  const path = resolve(root, "." + new URL(request.url, "http://localhost").pathname);
  if (path !== resolve(root) && !path.startsWith(root)) {
    response.writeHead(403).end();
    return;
  }
  try {
    const file = path === resolve(root) ? resolve(root, "index.html") : path;
    const mime = {
      ".html": "text/html",
      ".js": "text/javascript",
      ".css": "text/css",
      ".jpg": "image/jpeg",
      ".ttf": "font/ttf",
    };
    response.writeHead(200, { "Content-Type": mime[extname(file)] || "application/octet-stream" });
    response.end(await readFile(file));
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({
  headless: true,
  args: process.argv.includes("--listening")
    ? ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"]
    : [],
  executablePath: process.env.BANDUP_TEST_CHROME || undefined,
});
let profile = {
  name: "Jamie Nguyen",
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
let failSave = false,
  requests = [],
  rows = [];
let extraFixture = null,
  authenticated = true,
  adminPermissions = null;
const errors = [];
const context = await browser.newContext({
  viewport: { width: 1680, height: 1050 },
  acceptDownloads: true,
});
await context.route("**/*", async (route) => {
  const request = route.request(),
    url = new URL(request.url());
  // No real backend, identity, provider or external write can be reached by this check.
  if (url.origin !== origin) {
    if (
      ["fonts.googleapis.com", "fonts.gstatic.com"].includes(url.hostname) &&
      request.method() === "GET"
    )
      return route.continue();
    return route.abort();
  }
  const json = (body, status = 200) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
  const path = url.pathname;
  if (path.startsWith("/oauth2/"))
    return route.fulfill({ contentType: "text/html", body: "Synthetic identity destination" });
  if (!path.startsWith("/api/")) return route.continue();
  if (path === "/api/v1/profile/study-time") {
    assert.equal(request.method(),"POST");
    assert.equal(request.headers()["x-csrf-token"],"synthetic-csrf");
    return json({pulseId:crypto.randomUUID()});
  }
  if (request.method() !== "GET")
    requests.push({
      path,
      method: request.method(),
      body: request.postData(),
      headers: request.headers(),
    });
  if (path === "/api/v1/auth/session") return json({ authenticated, subject: "settings-fixture" });
  if (path === "/api/v1/auth/csrf")
    return json({ token: "synthetic-csrf", headerName: "X-CSRF-TOKEN" });
  if (path === "/api/v1/auth/logout")
    return route.fulfill({ contentType: "text/html", body: "Synthetic logout destination" });
  if (path === "/api/v1/admin/me/permissions")
    return adminPermissions
      ? json({ roles: ["synthetic-operator"], permissions: adminPermissions })
      : json({ detail: "Learner only" }, 403);
  if (path === "/api/v1/profile/me") return json(profile);
  if (path === "/api/v1/profile/preferences") {
    if (failSave)
      return json(
        { detail: "Synthetic save conflict. Reload the saved profile before retrying." },
        409,
      );
    const body = request.postDataJSON();
    assert.equal(body.expectedRevision, profile.revision);
    assert.equal(request.headers()["x-csrf-token"], "synthetic-csrf");
    profile = { ...profile, ...body, revision: profile.revision + 1 };
    return json(profile);
  }
  if (path === "/api/v1/profile/imports") {
    const body = request.postDataJSON();
    assert.equal(body.consent, true);
    assert.equal(body.source, "bandup_profile");
    assert.equal(body.preferences.roles, undefined);
    profile = { ...profile, ...body.preferences, revision: profile.revision + 1 };
    return json(profile);
  }
  if (path === "/api/v1/profile/privacy/requests") {
    if (request.method() === "GET") return json(rows);
    const body = request.postDataJSON();
    assert.equal(
      body.confirmation,
      body.kind === "DELETE" ? "DELETE MY ACCOUNT" : "EXPORT MY DATA",
    );
    assert.ok(request.headers()["idempotency-key"]);
    assert.equal(request.headers()["x-csrf-token"], "synthetic-csrf");
    const row = {
      id: "00000000-0000-4000-8000-000000000001",
      kind: body.kind,
      state: "REQUESTED",
      version: 1,
      createdAt: new Date().toISOString(),
    };
    rows = [row];
    return json(row, 202);
  }
  if (path.endsWith("/cancel")) {
    rows = [{ ...rows[0], state: "CANCELLED", version: 2 }];
    return json(rows[0]);
  }
  if (path.startsWith("/api/v1/profile/privacy/requests/")) return json(rows[0]);
  if (extraFixture) {
    const value = extraFixture(request, url);
    if (value) return json(value.body, value.status ?? 200);
  }
  if (path === "/api/v1/content/items") return json({ items: [], nextCursor: null });
  if (path === "/api/v1/practice/diagnostics") return json([]);
  throw new Error(`Unexpected fixture request: ${request.method()} ${path}`);
});
const page = await context.newPage();
page.setDefaultTimeout(10000);
page.on("pageerror", (error) => errors.push(error.message));
const settings = async () => {
  await page.goto(origin + "/#settings");
  await page.getByRole("heading", { name: "Profile & Study Settings" }).waitFor();
};
const button = (name) => page.getByRole("button", { name, exact: true });
try {
  await mkdir(artifacts, { recursive: true });
  if (process.argv.includes("--content")) {
    const suite = await import("./content-ui.mjs");
    adminPermissions = ["admin:access", "content:author", "content:review", "content:publish"];
    extraFixture = suite.fixture;
    await suite.check(page, origin, artifacts);
    assert.deepEqual(errors, []);
  } else if (process.argv.includes("--progress")) {
    const suite = await import("./progress-ui.mjs");
    extraFixture = suite.fixture;
    await suite.check(page, origin, artifacts);
    assert.deepEqual(errors, []);
  } else if (process.argv.includes("--speaking-feedback")) {
    const suite = await import("./speaking-feedback-ui.mjs");
    extraFixture = suite.fixture;
    await suite.check(page, origin, artifacts);
    assert.deepEqual(errors, []);
  } else if (process.argv.includes("--writing-feedback")) {
    const suite = await import("./writing-feedback-ui.mjs");
    extraFixture = suite.fixture;
    await suite.check(page, origin, artifacts);
    assert.deepEqual(errors, []);
  } else if (process.argv.includes("--library")) {
    const suite = await import("./library-ui.mjs");
    extraFixture = suite.fixture;
    await suite.check(page, origin, artifacts);
    assert.deepEqual(errors, []);
  } else if (process.argv.includes("--today")) {
    const suite = await import("./today-ui.mjs");
    extraFixture = suite.fixture;
    await suite.check(page, origin, artifacts);
    assert.deepEqual(errors, []);
  } else if (process.argv.includes("--study-time")) {
    const suite = await import("./study-time-ui.mjs");
    extraFixture=suite.fixture;
    await suite.check(page,origin,artifacts);
    assert.deepEqual(errors,[]);
  } else if (process.argv.includes("--m20")) {
    const suite = await import("./m20-ui.mjs");
    let languageAttempts = 0;
    profile = { ...profile, preferredLanguage:null, onboardingCompletedAt: null, onboardingStatus: "INCOMPLETE" };
    extraFixture = (request, url) => {
      if (url.pathname === "/api/v1/profile/language") {
        assert.equal(request.method(),"PATCH");
        assert.equal(request.headers()["x-csrf-token"],"synthetic-csrf");
        const {preferredLanguage}=request.postDataJSON();
        assert.ok(["en","vi"].includes(preferredLanguage));
        if (++languageAttempts === 1) return { status: 503, body: { detail: "Language unavailable" } };
        profile={...profile,preferredLanguage};
        return {body:{preferredLanguage}};
      }
      if (url.pathname === "/api/v1/profile/onboarding/complete") {
        profile = { ...profile, onboardingCompletedAt: new Date().toISOString(), onboardingStatus: "COMPLETED", revision: profile.revision + 1 };
        return { body: profile };
      }
      return suite.fixture(request, url, profile);
    };
    await suite.check(page, origin, artifacts);
    assert.deepEqual(errors, []);
  } else if (process.argv.includes("--m12")) {
    const suite = await import("./m12-ui.mjs");
    adminPermissions = ["admin:access", "content:author", "content:review", "content:publish"];
    extraFixture = suite.fixture;
    await suite.check(page, origin, artifacts);
    assert.deepEqual(errors, []);
  } else if (process.argv.includes("--skill-bank") || process.argv.includes("--diagnostic-bank")) {
    const suite = await import(process.argv.includes("--diagnostic-bank") ? "./diagnostic-ui.mjs" : "./skill-bank-ui.mjs");
    adminPermissions = ["admin:access", "content:author"];
    extraFixture = suite.fixture;
    await suite.check(page, origin);
    assert.deepEqual(errors, []);
  } else if (process.argv.includes("--coach-v5")) {
    const suite = await import("./coach-v5.mjs");
    extraFixture = suite.fixture;
    await suite.check(page, origin);
    assert.deepEqual(errors, []);
  } else if (process.argv.includes("--coach")) {
    const coach = await import("./coach-ui.mjs");
    extraFixture = coach.fixture;
    await coach.check(page, origin, artifacts);
    assert.deepEqual(errors, []);
  } else if (process.argv.includes("--m10e")) {
    const lessons = await import("./m10e-ui.mjs");
    adminPermissions = ["admin:access", "content:author"];
    extraFixture = lessons.fixture;
    await lessons.check(page, origin, artifacts);
    assert.deepEqual(errors, []);
  } else if (process.argv.includes("--exam")) {
    const exams = await import("./exam-ui.mjs");
    adminPermissions = ["admin:access", "content:review", "content:publish"];
    extraFixture = exams.fixture;
    await exams.check(page, origin, artifacts);
    assert.deepEqual(errors, []);
  } else if (
    process.argv.includes("--reading-admin") ||
    process.argv.includes("--listening-admin")
  ) {
    const bank = await import("./reading-admin-ui.mjs");
    adminPermissions = ["admin:access", "content:author", "content:review", "content:publish"];
    extraFixture = bank.fixture;
    await bank.checkBank(page, origin, artifacts);
    assert.deepEqual(errors, []);
  } else if (process.argv.includes("--reading") || process.argv.includes("--listening")) {
    const reading = await import("./reading-ui.mjs");
    extraFixture = reading.fixture;
    await reading.checkReading(page, origin, artifacts);
    assert.deepEqual(errors, []);
  } else await checkSettings();
} finally {
  await browser.close();
  await new Promise((resolve) => {
    server.close(resolve);
    server.closeAllConnections();
  });
}
async function checkSettings() {
  await settings();
  assert.ok(
    await page.evaluate(async () => {
      const regular = await document.fonts.load("400 16px Plus Jakarta Sans");
      const bold = await document.fonts.load("700 16px Plus Jakarta Sans");
      return regular.length > 0 && bold.length > 0;
    }),
    "Plus Jakarta Sans regular and bold must actually load",
  );
  await button("Show AI Coach").click();
  await button("Collapse AI Coach panel").click();
  assert.equal(await page.getByRole("complementary", { name: "Contextual AI Coach" }).count(), 0);
  await button("Show AI Coach").click();
  await page.getByRole("complementary", { name: "Contextual AI Coach" }).waitFor();
  await page.keyboard.press("Escape");
  assert.equal(await page.getByRole("group", {name:"Language"}).getByRole("button",{name:"English"}).getAttribute("aria-pressed"),"true");
  await page.locator("#set-name").fill("Jamie Updated");
  await page.locator("#set-target").selectOption("Band 7.5");
  await page.locator("#set-commit").selectOption("15 min / day");
  await button("Save Changes").click();
  await page.getByRole("status").filter({ hasText: "Preferences saved" }).waitFor();
  await settings();
  assert.equal(await page.locator("#set-name").inputValue(), "Jamie Updated");
  assert.equal(await page.locator("#set-target").inputValue(), "Band 7.5");
  assert.equal(await page.locator("#set-commit").inputValue(), "15 min / day");
  failSave = true;
  await page.locator("#set-name").fill("Unsaved edit");
  await button("Save Changes").click();
  await page.getByRole("alert").filter({ hasText: "Synthetic save conflict" }).waitFor();
  assert.equal(await page.locator("#set-name").inputValue(), "Unsaved edit");
  assert.equal(await button("Save Changes").isEnabled(), true);
  failSave = false;
  await settings();
  console.log("PASS Settings save, revision + CSRF, reload and failed-save edit preservation");

  await page.getByText("Import an old profile from this browser", { exact: true }).click();
  assert.equal(await button("Import preferences").isDisabled(), true);
  await page.evaluate(() =>
    localStorage.setItem(
      "bandup_profile",
      JSON.stringify({ schemaVersion: 1, name: "Legacy learner", roles: ["admin"] }),
    ),
  );
  await page.getByRole("checkbox").check();
  await button("Import preferences").click();
  await page.getByRole("status").filter({ hasText: "Import recorded" }).waitFor();
  assert.equal(await page.locator("#set-name").inputValue(), "Legacy learner");
  console.log("PASS Import remains consent-gated and excludes roles");

  const submit = button("Submit data request");
  assert.equal(await submit.isDisabled(), true);
  await page
    .getByRole("textbox", { name: "Type EXPORT MY DATA", exact: true })
    .fill("EXPORT MY DATA");
  await page.getByRole("combobox", { name: "Data request", exact: true }).selectOption("DELETE");
  assert.equal(
    await page.getByRole("textbox", { name: "Type DELETE MY ACCOUNT", exact: true }).inputValue(),
    "",
  );
  assert.equal(await submit.isDisabled(), true);
  await page
    .getByRole("textbox", { name: "Type DELETE MY ACCOUNT", exact: true })
    .fill("DELETE MY ACCOUNT");
  await submit.click();
  await page.getByRole("status").filter({ hasText: "Saved request" }).waitFor();
  await button("Check request details").click();
  await page.getByRole("status").filter({ hasText: "Saved state: Requested" }).waitFor();
  await button("Cancel request before processing").click();
  await page.getByText("Cancelled", { exact: true }).waitFor();
  assert.equal(requests.filter((r) => r.path === "/api/v1/profile/privacy/requests").length, 1);
  console.log(
    "PASS Request kind reset, exact confirmation, single submission, details and cancellation",
  );

  await settings();
  await button("Open Onboarding Wizard").click();
  assert.equal(new URL(page.url()).hash, "#onboarding");
  await settings();
  await button("Retake Adaptive Diagnostic").click();
  await page.getByRole("heading", { name: "Diagnostic & Transfer" }).waitFor();
  await settings();
  assert.equal(
    await page.getByRole("link", { name: "Change password securely" }).getAttribute("href"),
    "/oauth2/authorization/bandup?action=password",
  );
  await button("Verify identity again").click();
  await page.waitForURL("**/oauth2/authorization/bandup?action=privacy");
  console.log("PASS Onboarding/diagnostic navigation and identity destinations");

  // Reset synthetic data for review images; no fixture writes leave this browser.
  rows = [];
  profile.name = "Jamie Nguyen";
  for (const width of [1680, 1280, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 1050 });
    await settings();
    const level = page.locator("#set-level");
    await level.focus();
    assert.ok(
      await level.evaluate((el) => {
        const style = getComputedStyle(el);
        return (
          style.appearance === "none" &&
          style.backgroundImage !== "none" &&
          style.backgroundPositionX.includes("14px") &&
          parseFloat(style.paddingRight) >= 40
        );
      }),
      `Inset select arrow must remain visible on focus at ${width}px`,
    );
    await level.blur();
    const surfaces = page.locator(".settings-surface");
    for (const surface of await surfaces.all()) {
      await surface.scrollIntoViewIfNeeded();
      await page.waitForFunction(
        (el) => !el.classList.contains("settings-reveal-pending"),
        await surface.elementHandle(),
      );
    }
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      `Overflow at ${width}px`,
    );
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(850);
    if ([1680, 390].includes(width))
      await page.screenshot({ path: `${artifacts}/settings-${width}.png`, fullPage: true });
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await settings();
  assert.equal(await page.locator(".settings-reveal-pending").count(), 0);
  await page.locator("#set-name").focus();
  assert.equal(
    await page.locator("#set-name").evaluate((el) => getComputedStyle(el).outlineStyle),
    "solid",
  );
  assert.equal(
    await page
      .locator(".settings-surface")
      .first()
      .evaluate((el) => getComputedStyle(el).opacity),
    "1",
  );
  console.log("PASS Six responsive widths, scroll reveals, reduced motion and keyboard focus");
  await page.setViewportSize({ width: 1680, height: 1050 });
  await settings();
  const logout = page.waitForRequest((r) => new URL(r.url()).pathname === "/api/v1/auth/logout");
  await button("Sign out").click();
  const logoutRequest = await logout;
  assert.equal(logoutRequest.method(), "POST");
  assert.match(logoutRequest.postData(), /_csrf=synthetic-csrf/);
  assert.deepEqual(errors, []);
  console.log("PASS Native sign-out form retains CSRF; zero browser runtime errors");
  if (process.argv.includes("--all-routes")) {
    const rounded = await import("./rounded-ui.mjs");
    extraFixture = rounded.fixture;
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await rounded.checkRoundedUi({
      page,
      origin,
      artifacts,
      setIdentity: (value, grants) => {
        authenticated = value;
        adminPermissions = grants;
      },
    });
    assert.deepEqual(errors, []);
  }
}
