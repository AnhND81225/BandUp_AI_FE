// Browser regression against the built FE with synthetic HTTP fixtures only.
// Uses the existing BE browser harness's Playwright via BANDUP_PLAYWRIGHT_MODULE.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { resolve, extname } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../dist/", import.meta.url));
const artifacts = fileURLToPath(new URL("../artifacts/public/", import.meta.url));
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
  executablePath: process.env.BANDUP_TEST_CHROME || undefined,
});
const context = await browser.newContext();
let session = "anonymous";
let releaseSession;
const loadingResponse = new Promise((resolve) => {
  releaseSession = resolve;
});
const unexpected = [],
  errors = [];
await context.route("**/*", async (route) => {
  const url = new URL(route.request().url());
  if (url.origin !== origin) {
    if (
      ["fonts.googleapis.com", "fonts.gstatic.com"].includes(url.hostname) &&
      route.request().method() === "GET"
    )
      return route.continue();
    return route.abort();
  }
  if (url.pathname === "/api/v1/auth/session") {
    if (session === "loading") await loadingResponse;
    return route.fulfill({
      status: session === "error" ? 503 : 200,
      contentType: "application/json",
      body: JSON.stringify(
        session === "error" ? { detail: "Fixture offline" } : { authenticated: false },
      ),
    });
  }
  if (url.pathname === "/oauth2/authorization/bandup")
    return route.fulfill({ contentType: "text/html", body: "Synthetic identity destination" });
  if (url.pathname.startsWith("/api/")) {
    unexpected.push(url.pathname);
    return route.abort();
  }
  return route.continue();
});
const page = await context.newPage();
page.setDefaultTimeout(10000);
page.on("pageerror", (e) => errors.push(e.message));
const noClipping = async () =>
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    "Horizontal clipping",
  );
try {
  await mkdir(artifacts, { recursive: true });
  for (const width of [390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(origin);
    await page.getByRole("heading", { level: 1, name: /Learn IELTS/ }).waitFor();
    await noClipping();
    assert.equal(await page.getByRole("heading", { level: 1 }).count(), 1);
    assert.ok(
      (await page.locator("body").innerText()).split(/\s+/).length < 550,
      "Landing copy exceeds concise budget",
    );
    assert.equal(await page.locator(".navcta").evaluate((el) => el.inert), true);
    assert.ok(
      await page
        .locator("#statement-section")
        .evaluate((el) => el.getBoundingClientRect().height < innerHeight),
      "Reduced motion retains pinned scroll space",
    );
    await page
      .locator(
        '#public-main [aria-label="BandUp AI 3D mascot"] canvas, #public-main img[alt="BandUp AI 3D mascot"]',
      )
      .first()
      .waitFor();
    if (width < 1024) {
      const menu = page.getByRole("button", { name: "Menu", exact: true });
      await menu.click();
      await page.getByRole("button", { name: "Explore", exact: true }).waitFor();
      await menu.click();
    }
    await page.screenshot({ path: resolve(artifacts, `landing-${width}.png`) });
    await page.locator("#skills-section").scrollIntoViewIfNeeded();
    assert.equal(await page.locator("#skills-section button img").count(), 4);
    await noClipping();
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await page.getByRole("heading", { name: "Welcome to BandUp AI" }).waitFor();
    await noClipping();
    assert.equal(
      await page.getByRole("textbox").count(),
      0,
      "Native auth must not introduce password forms",
    );
    await page.screenshot({ path: resolve(artifacts, `login-${width}.png`) });
    await page.getByRole("button", { name: "Back to introduction" }).click();
    await page.locator("#public-main").waitFor();
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(origin);
  await page.locator("#public-main").waitFor();
  await page.waitForFunction(() =>
    [...document.querySelectorAll("h1 span[style]")].every(
      (el) => el.style.filter === "none" && el.style.color.startsWith("rgb("),
    ),
  );
  assert.equal(await page.locator(".navcta").evaluate((el) => el.inert), true);
  await page.evaluate(() => window.scrollTo(0, innerHeight * 2.8));
  await page.waitForFunction(() => document.querySelector(".navcta").inert === false);
  await page.locator("#skills-section").scrollIntoViewIfNeeded();
  await page.screenshot({ path: resolve(artifacts, "scroll-skills.png") });
  console.log("PASS responsive, copy, reduced motion and scroll reveal");
  // Deep link remains intact until the existing OAuth handler captures it.
  await page.goto(origin + "/#settings");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/oauth2/authorization/bandup");
  assert.equal(
    await page.evaluate(() => sessionStorage.getItem("bandup_return_hash")),
    "#settings",
  );
  console.log("PASS native OAuth and return hash");
  session = "loading";
  await page.goto(origin + "/#settings");
  await page.locator(".study-wait-page").waitFor();
  await page.getByText("Checking your session…", { exact: true }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Sign in" }).count(), 0);
  await page.locator(".study-wait img").evaluate(img=>img.decode());
  await page.screenshot({path:resolve(artifacts,"loading.png"),animations:"disabled"});
  session = "anonymous";
  releaseSession();
  await page.getByRole("button", { name: "Sign in" }).waitFor({ state: "visible" });
  await page.waitForFunction(() => !document.querySelector(".action-pill-btn").disabled);
  console.log("PASS loading");
  session = "error";
  await page.reload();
  await page.getByRole("alert").waitFor();
  await page.getByRole("button", { name: "Back to introduction" }).click();
  await page.locator("#public-main").waitFor();
  session = "anonymous";
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  await page.getByRole("button", { name: "Sign in" }).waitFor();
  assert.equal(new URL(page.url()).hash, "#settings");
  assert.deepEqual(unexpected, []);
  assert.deepEqual(errors, []);
  console.log(
    "PASS public UI: responsive 390/768/1024/1440, concise copy, reduced motion, scroll reveal, landing/login navigation, loading/error/retry, native auth and protected return hash.",
  );
} finally {
  releaseSession?.();
  await context.unrouteAll({ behavior: "ignoreErrors" });
  await context.close();
  await browser.close();
  server.close();
}
