// Built FE against synthetic API fixtures. No application server, env loading or real IdP.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { resolve, extname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("../dist/", import.meta.url)));
const artifacts = fileURLToPath(new URL("../artifacts/identity/", import.meta.url));
const { chromium } = await import(process.env.BANDUP_PLAYWRIGHT_MODULE || "playwright");
const server = createServer(async (request, response) => {
  const path = resolve(root, "." + new URL(request.url, "http://localhost").pathname);
  if (path !== resolve(root) && !path.startsWith(root + "/")) return response.writeHead(403).end();
  try {
    const file = path === resolve(root) ? resolve(root, "index.html") : path;
    response.writeHead(200, { "Content-Type": ({ ".html": "text/html", ".js": "text/javascript", ".css": "text/css" })[extname(file)] || "application/octet-stream" });
    response.end(await readFile(file));
  } catch { response.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ headless: true, executablePath: process.env.BANDUP_TEST_CHROME || undefined });
const context = await browser.newContext();
const actor = "00000000-0000-0000-0000-000000000001";
let authenticated = true, securityAdmin = true, failMutation = false, inherited = false, self = false;
let roles = [], mutations = [];
const errors = [], unexpected = [];
await context.route("**/*", async route => {
  const url = new URL(route.request().url());
  const json = (body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
  if (url.origin !== origin) return route.abort();
  if (url.pathname === "/api/v1/auth/session") return json({ authenticated, subject: authenticated ? actor : undefined });
  if (url.pathname === "/api/v1/admin/me/permissions") return json({ roles: [securityAdmin ? "SECURITY_ADMIN" : "AI_VIEWER"], permissions: securityAdmin ? ["admin:access", "identity:roles:manage"] : ["admin:access", "ai:usage:read"] });
  if (url.pathname === "/api/v1/auth/csrf") return json({ token: "synthetic-csrf", headerName: "X-XSRF-TOKEN" });
  const user = () => ({ id: self ? actor : "00000000-0000-0000-0000-000000000002", email: "synthetic+rag@example.invalid", enabled: true, roles: inherited ? ["KNOWLEDGE_PUBLISHER"] : roles, directRoles: inherited ? [] : roles, availableRoles: ["KNOWLEDGE_PUBLISHER", "KNOWLEDGE_AUTHOR"] });
  if (url.pathname === "/api/v1/admin/identity/users") {
    assert.equal(url.searchParams.get("email"), "synthetic+rag@example.invalid");
    return json(user());
  }
  if (/\/api\/v1\/admin\/identity\/users\/[^/]+\/roles/.test(url.pathname)) {
    assert.equal(route.request().method(), "POST");
    assert.equal(route.request().headers()["x-xsrf-token"], "synthetic-csrf");
    assert.match(route.request().headers()["idempotency-key"], /^[a-f0-9-]{36}$/);
    const body = route.request().postDataJSON(); mutations.push(body);
    if (failMutation) return json({ detail: "Synthetic dependency unavailable; check saved state." }, 503);
    roles = body.granted ? [...new Set([...roles, body.role])] : roles.filter(r => r !== body.role);
    return json(user());
  }
  if (url.pathname === "/oauth2/authorization/bandup") return route.fulfill({ contentType: "text/html", body: "Synthetic native identity destination" });
  if (url.pathname.startsWith("/api/")) { unexpected.push(url.pathname); return route.abort(); }
  return route.continue();
});
const page = await context.newPage(); page.setDefaultTimeout(10000);
page.on("pageerror", error => errors.push(error.message));
const find = async () => {
  await page.getByRole("textbox", { name: "Account email" }).fill("synthetic+rag@example.invalid");
  await page.getByRole("button", { name: "Find account", exact: true }).click();
  await page.getByText("synthetic+rag@example.invalid · Enabled", { exact: true }).waitFor();
};
try {
  await mkdir(artifacts, { recursive: true });
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(origin + "/#admin");
    await page.getByRole("heading", { name: "Account access", exact: true }).waitFor();
    await find();
    assert.ok(await page.getByRole("button", { name: "Grant KNOWLEDGE_PUBLISHER", exact: true }).isDisabled());
    await page.getByRole("textbox", { name: "Reason for access change" }).fill("Synthetic local UI access check");
    assert.equal(await page.getByRole("button", { name: "Grant KNOWLEDGE_PUBLISHER", exact: true }).isEnabled(), true);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "Admin horizontal clipping");
    await page.screenshot({ path: resolve(artifacts, `account-access-${width}.png`), fullPage: true });
  }
  await page.getByRole("button", { name: "Grant KNOWLEDGE_PUBLISHER", exact: true }).click();
  assert.equal(mutations.length, 0, "No mutation before explicit confirmation");
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  assert.equal(mutations.length, 0);
  await page.getByRole("button", { name: "Grant KNOWLEDGE_PUBLISHER", exact: true }).click();
  await page.getByRole("button", { name: "Confirm access change", exact: true }).click();
  await page.getByText("Access change verified and audited.", { exact: false }).waitFor();
  await page.getByRole("button", { name: "Revoke KNOWLEDGE_PUBLISHER", exact: true }).waitFor();
  assert.equal(mutations.length, 1);
  failMutation = true;
  await page.getByRole("textbox", { name: "Reason for access change" }).fill("Synthetic failure check");
  await page.getByRole("button", { name: "Revoke KNOWLEDGE_PUBLISHER", exact: true }).click();
  await page.getByRole("button", { name: "Confirm access change", exact: true }).click();
  await page.getByText("Search this account again", { exact: false }).waitFor();
  assert.equal(mutations.length, 2, "Mutations are never retried automatically");
  assert.equal(await page.getByRole("list", { name: "Account roles" }).count(), 0);
  inherited = true; failMutation = false;
  await find();
  await page.getByRole("textbox", { name: "Reason for access change" }).fill("Synthetic inheritance check");
  assert.ok(await page.getByRole("button", { name: "Revoke KNOWLEDGE_PUBLISHER", exact: true }).isDisabled());
  self = true; inherited = false;
  await page.reload(); await find();
  await page.getByRole("textbox", { name: "Reason for access change" }).fill("Synthetic self check");
  assert.ok(await page.getByRole("button", { name: "Revoke KNOWLEDGE_PUBLISHER", exact: true }).isDisabled());
  securityAdmin = false;
  await page.reload();
  await page.getByText("A security administrator is required", { exact: false }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Find account", exact: true }).count(), 0);
  authenticated = false;
  await page.goto(origin + "/#admin");
  await page.reload();
  await page.getByRole("button", { name: "New here? Create an account", exact: true }).click();
  await page.waitForURL("**/oauth2/authorization/bandup?action=register");
  assert.equal(await page.evaluate(() => sessionStorage.getItem("bandup_return_hash")), "#admin");
  assert.deepEqual(errors, []); assert.deepEqual(unexpected, []);
  console.log("PASS identity UI: responsive 390/768/1440, explicit confirmation/cancel, CSRF, real DTO update, unknown-outcome recovery, inherited/self protection, viewer denial and native registration return hash.");
} catch (error) {
  console.error("Synthetic UI state:", await page.locator("body").innerText(), errors, unexpected);
  throw error;
} finally {
  await context.unrouteAll({ behavior: "ignoreErrors" });
  await context.close(); await browser.close(); server.close();
}
