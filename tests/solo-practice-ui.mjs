import { checkPresentation } from "./presentation-checks.mjs";
// Built application, synthetic API fixtures only. Does not run server.ts or load env files.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { resolve, extname } from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(fileURLToPath(new URL("../dist/", import.meta.url)));
const artifacts = fileURLToPath(new URL("../artifacts/solo-admin/", import.meta.url));
const { chromium } = await import(process.env.BANDUP_PLAYWRIGHT_MODULE || "playwright");
const server = createServer(async (request, response) => {
  const path = resolve(root, "." + new URL(request.url, "http://localhost").pathname);
  if (path !== root && !path.startsWith(root + "/")) return response.writeHead(403).end();
  try {
    response.writeHead(200, { "Content-Type": ({ ".js": "text/javascript", ".css": "text/css", ".html": "text/html" })[extname(path)] || (path === root ? "text/html" : "application/octet-stream") });
    response.end(await readFile(path === root ? resolve(root, "index.html") : path));
  } catch { response.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({headless:true, executablePath:process.env.BANDUP_TEST_CHROME || undefined});
const context = await browser.newContext();
const uuid = n => `00000000-0000-0000-0000-${String(n).padStart(12,"0")}`;
const starter = JSON.parse(await readFile(new URL("../public/practice/writing-starter-v1.json", import.meta.url), "utf8"));
const pack = { ...starter, prompts: [starter.prompts[0], starter.prompts[8]] };
const errors = [], unexpected = [], writes = [];
let rows = [], owner = true, failPublish = false, unknownVersion = null, changedOnRead = null, expectedTaskCount = 2;
await context.route("**/*", async route => {
  const url = new URL(route.request().url()), path = url.pathname;
  if (url.origin !== origin) return route.abort();
  const json = (data, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(data) });
  if (path === "/api/v1/auth/session") return json({ authenticated: true, subject: uuid(99) });
  if (path === "/api/v1/admin/me/permissions") return json({ roles: [owner ? "ADMIN" : "KNOWLEDGE_PUBLISHER"], permissions: ["admin:access", "content:publish", ...(owner ? ["content:author", "content:review", "content:owner-publish", "identity:roles:manage"] : [])] });
  if (path === "/api/v1/auth/csrf") return json({ token: "fixture-csrf", headerName: "X-XSRF-TOKEN" });
  if (path === "/api/v1/admin/content/items") return json(rows);
  if (path === "/api/v1/admin/content/practice/imports") {
    assert.equal(route.request().method(), "POST");
    assert.equal(route.request().headers()["x-xsrf-token"], "fixture-csrf");
    assert.match(route.request().headers()["idempotency-key"], /^[a-f0-9-]{36}$/);
    const input = route.request().postDataJSON(); writes.push({ path, input });
    assert.equal(input.tasks.length, expectedTaskCount);
    assert.ok(!JSON.stringify(input).includes("reviewerId"));
    assert.ok(!JSON.stringify(input).includes("APPROVED"));
    rows = input.tasks.map((task, i) => ({ ...task, id: uuid(i + 1), item_id: uuid(i + 11), state: "DRAFT", version: 0, approval_policy: "OWNER_APPROVAL", body: { prompt: task.prompt, minutes: task.minutes, minWords: task.minWords } }));
    return json({ sourceId: uuid(50), approvalPolicy: "OWNER_APPROVAL", drafts: rows.map(row => ({ id: row.item_id, versionId: row.id, title: row.title, state: row.state, version: row.version })) });
  }
  const publication = path.match(/^\/api\/v1\/admin\/content\/practice\/items\/([^/]+)\/versions\/([^/]+)\/publish$/);
  if (publication) {
    assert.equal(route.request().headers()["x-xsrf-token"], "fixture-csrf");
    const input = route.request().postDataJSON(); writes.push({ path, input });
    assert.equal(Object.hasOwn(input, "reason"), false);
    assert.equal(input.contentReviewed, true); assert.equal(input.permittedDisplay, true); assert.equal(input.expectedVersion, 0);
    if (failPublish) return json({ detail: "Synthetic publication outcome unavailable. Inspect saved state." }, 503);
    const row = rows.find(row => row.id === publication[2]); row.state = "PUBLISHED"; row.version++;
    if (row.id === unknownVersion) return json({ detail: "Synthetic response lost after commit. Inspect saved state." }, 503);
    return json({ id: row.item_id, versionId: row.id, state: row.state, version: row.version, approvalPolicy: "OWNER_APPROVAL" });
  }
  const detail = path.match(/^\/api\/v1\/admin\/content\/items\/([^/]+)\/versions\/([^/]+)$/);
  if (detail) {
    const row = rows.find(row => row.id === detail[2]);
    if (row.id === changedOnRead) { row.state = "PUBLISHED"; row.version++; changedOnRead = null; }
    return json(row);
  }
  if (path === "/api/v1/admin/content/rag") return json({ control: { active_policy: "exact-v1", version: 0 }, model: "fixture", dimension: 1536, indexes: [], retrieval: { requests: 0, noContext: 0, p95Ms: null }, reviewedCases: 0, productionQualityGate: "Synthetic fixture only", recentTraces: [] });
  if (path.startsWith("/api/v1/admin/content/")) return json([]);
  if (path.startsWith("/api/")) { unexpected.push(path); return route.abort(); }
  return route.continue();
});
const page = await context.newPage(); page.setDefaultTimeout(10000);
page.on("pageerror", error => errors.push(error.message));
const panel = page.getByRole("region", { name: "Writing practice", exact: true });
const preview = page.getByRole("region", { name: "Owner practice preview", exact: true });
async function open() {
  await page.goto(origin + "/#admin");
  await page.getByRole("button", { name: "Content", exact: true }).click();
  await page.getByRole("navigation", { name: "Content tools" }).getByRole("button", { name: "Writing imports", exact: true }).click();
}
async function confirmFields() {
  await preview.getByLabel("I have reviewed this prompt and its task requirements.", { exact: true }).check();
  await preview.getByLabel("I confirm BandUp may display this content for practice.", { exact: true }).check();
  assert.equal(await preview.getByRole("textbox").count(), 0, "No typed reason is required");
}
try {
  await mkdir(artifacts, { recursive: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 }); await open();
    await panel.getByText("No owner practice drafts saved yet.").waitFor();
    await checkPresentation(page);
    if (width === 390) {
      const saved = page.waitForEvent("download");
      await panel.getByRole("link", { name: "Download starter pack (10 prompts)", exact: true }).click();
      const download = await saved;
      assert.equal(download.suggestedFilename(), "writing-starter-v1.json");
      const downloaded = JSON.parse(await readFile(await download.path(), "utf8"));
      assert.equal(downloaded.prompts.length, 10, "The button retains the real starter download");
    }

    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await panel.getByLabel("Writing practice pack", { exact: true }).setInputFiles({ name: "starter.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(pack)) });
    await panel.getByRole("region", { name: "Practice pack preview" }).waitFor();
    assert.equal(writes.length, 0, "Selecting a file never approves or imports it");
    await page.screenshot({ path: resolve(artifacts, `practice-preview-${width}.png`), fullPage: true });
  }
  await panel.getByRole("button", { name: "Import practice drafts", exact: true }).click();
  await panel.getByText("Practice drafts saved.", { exact: false }).waitFor();
  await panel.getByRole("button", { name: "Preview Community libraries", exact: true }).click();
  await preview.getByText(pack.prompts[0].draft.prompt, { exact: true }).waitFor();
  assert.equal(await preview.getByText("Writing Task 2", { exact: false }).count(), 1);
  assert.equal(await panel.locator('.ui-status[data-state="DRAFT"]').first().textContent(), "Draft");
  await checkPresentation(page);
  const publish = preview.getByRole("button", { name: "Confirm and publish practice", exact: true });
  assert.ok(await publish.isDisabled());
  await preview.getByLabel("I have reviewed this prompt and its task requirements.", { exact: true }).check();
  assert.ok(await publish.isDisabled());
  await confirmFields();
  await publish.click(); await panel.getByText("Owner-confirmed practice published.", { exact: false }).waitFor();
  assert.equal(writes.length, 2);
  await page.getByText("Advanced content workflows", { exact: true }).click();
  assert.equal(await page.getByRole("button", { name: "Retire revision", exact: true }).count(), 1, "Owner publications retain the existing retirement action");
  await page.getByText("Advanced content workflows", { exact: true }).click();
  await panel.getByRole("button", { name: "Preview Community libraries", exact: true }).click();
  await preview.getByText("Available in Learning Hub.", { exact: true }).waitFor();
  assert.equal(await publish.count(), 0, "A saved publication cannot be approved again");
  await preview.getByRole("button", { name: "Close practice preview", exact: true }).click();
  await panel.getByRole("button", { name: "Preview Bus journeys", exact: true }).click();
  await confirmFields(); failPublish = true;
  await publish.click(); await panel.getByText("Synthetic publication outcome unavailable.", { exact: false }).waitFor();
  assert.equal(writes.length, 3, "Unknown outcomes never replay a mutation");
  assert.equal(await preview.count(), 0, "Reopen saved state before retrying");
  await panel.getByRole("button", { name: "Preview Bus journeys", exact: true }).click();
  await preview.getByText(pack.prompts[1].draft.prompt, { exact: true }).waitFor();
  assert.ok(await publish.isDisabled(), "Confirmation is reset on every saved preview");
  await page.screenshot({ path: resolve(artifacts, "saved-owner-practice.png"), fullPage: true });
  async function loadPack(value) {
    rows = []; failPublish = false; unknownVersion = null;
    expectedTaskCount = value.prompts.length;
    await page.reload();
    await page.getByRole("button", { name: "Content", exact: true }).click();
    await page.getByRole("navigation", { name: "Content tools" }).getByRole("button", { name: "Writing imports", exact: true }).click();
    await panel.getByText("No owner practice drafts saved yet.", { exact: true }).waitFor();
    await panel.getByLabel("Writing practice pack", { exact: true }).setInputFiles({ name: "bulk.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(value)) });
    await panel.getByRole("button", { name: "Import practice drafts", exact: true }).click();
    await panel.getByText("Practice drafts saved.", { exact: false }).waitFor();
  }
  async function reviewSelection(count) {
    await panel.getByRole("button", { name: `Review selected (${count})`, exact: true }).click();
    await preview.getByRole("heading", { level: 4 }).first().waitFor();
    assert.equal(await preview.getByRole("heading", { level: 4 }).count(), count);
    const action = preview.getByRole("button", { name: `Confirm and publish ${count} practices`, exact: true });
    assert.ok(await action.isDisabled());
    await preview.getByLabel("I have reviewed every displayed prompt and its task requirements.", { exact: true }).check();
    assert.ok(await action.isDisabled());
    await preview.getByLabel("I confirm BandUp may display all of these prompts for practice.", { exact: true }).check();
    assert.ok(await action.isEnabled());
    return action;
  }
  await loadPack(pack);
  let before = writes.length;
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await panel.getByLabel("Select all drafts", { exact: true }).check();
    const bulk = await reviewSelection(2);
    await preview.getByText(pack.prompts[0].draft.prompt, { exact: true }).waitFor();
    await preview.getByText(pack.prompts[1].draft.prompt, { exact: true }).waitFor();
    assert.equal(writes.length, before, "Selecting/reviewing never publishes");
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await checkPresentation(page);
    await page.screenshot({ path: resolve(artifacts, `bulk-practice-${width}.png`), fullPage: true });
    if (width !== 1440) await preview.getByRole("button", { name: "Close practice preview", exact: true }).click();
    else {
      await panel.getByLabel("Select Bus journeys", { exact: true }).uncheck();
      assert.equal(await preview.count(), 0, "Selection changes invalidate the confirmed preview");
      await panel.getByLabel("Select Bus journeys", { exact: true }).check();
      await (await reviewSelection(2)).click();
    }
  }
  await panel.getByText("2 practices published.", { exact: false }).waitFor();
  assert.equal(writes.length, before + 2);
  assert.ok(rows.every(row => row.state === "PUBLISHED"));
  assert.ok(await panel.getByLabel("Select Community libraries", { exact: true }).isDisabled());
  assert.ok(await panel.getByLabel("Select Bus journeys", { exact: true }).isDisabled());
  assert.equal(await panel.getByRole("list", { name: "Publication results", exact: true }).getByRole("listitem").count(), 2);

  const triple = { ...starter, prompts: [starter.prompts[0], starter.prompts[8], starter.prompts[1]] };
  await loadPack(triple); before = writes.length;
  unknownVersion = rows[1].id;
  await panel.getByLabel("Select all drafts", { exact: true }).check();
  await (await reviewSelection(3)).click();
  await panel.getByText("1 of 3 publications confirmed.", { exact: false }).waitFor();
  const outcomes = panel.getByRole("list", { name: "Publication results", exact: true });
  await outcomes.getByText("Community libraries · Published", { exact: true }).waitFor();
  await outcomes.getByText("Bus journeys · Not confirmed", { exact: false }).waitFor();
  await outcomes.getByText(`${triple.prompts[2].draft.title} · Not attempted`, { exact: true }).waitFor();
  assert.equal(writes.length, before + 2, "Stop after the ambiguous response; do not send the third publication");
  assert.equal(await preview.count(), 0, "Reopen current state before another attempt");
  await checkPresentation(page);
  await page.screenshot({ path: resolve(artifacts, "bulk-partial-publication.png"), fullPage: true });
  await panel.getByRole("button", { name: "Preview Bus journeys", exact: true }).click();
  await preview.getByText("Available in Learning Hub.", { exact: true }).waitFor();
  assert.equal(await publish.count(), 0, "An unconfirmed committed publication must not be replayed");
  await preview.getByRole("button", { name: "Close practice preview", exact: true }).click();
  await panel.getByLabel("Select all drafts", { exact: true }).check();
  await panel.getByRole("button", { name: "Review selected (1)", exact: true }).click();
  await preview.getByText(triple.prompts[2].draft.prompt, { exact: true }).waitFor();
  assert.ok(await publish.isDisabled());
  await confirmFields(); await publish.click();
  await panel.getByText("Owner-confirmed practice published.", { exact: false }).waitFor();
  assert.ok(rows.every(row => row.state === "PUBLISHED"));
  assert.equal(writes.length, before + 3, "Only the remaining draft is sent after a fresh preview");
  rows = Array.from({ length: 21 }, (_, i) => ({
    ...pack.prompts[0].draft, title: `Selection limit ${i + 1}`, id: uuid(i + 101), item_id: uuid(i + 201),
    state: "DRAFT", version: 0, approval_policy: "OWNER_APPROVAL",
    body: { prompt: `Synthetic bounded selection prompt ${i + 1}`, minutes: 40, minWords: 250 },
  }));
  await page.reload();
  await page.getByRole("button", { name: "Content", exact: true }).click();
  await page.getByRole("navigation", { name: "Content tools" }).getByRole("button", { name: "Writing imports", exact: true }).click();
  await panel.getByLabel("Select first 20 drafts", { exact: true }).check();
  assert.ok(await panel.getByRole("button", { name: "Review selected (20)", exact: true }).isEnabled());
  assert.ok(await panel.getByLabel("Select Selection limit 21", { exact: true }).isDisabled());
  await panel.getByLabel("Select Selection limit 1", { exact: true }).uncheck();
  assert.ok(await panel.getByLabel("Select Selection limit 21", { exact: true }).isEnabled());
  await panel.getByLabel("Select Selection limit 21", { exact: true }).check();
  await panel.getByRole("button", { name: "Clear selection", exact: true }).click();
  assert.ok(await panel.getByRole("button", { name: "Review selected (0)", exact: true }).isDisabled());
  await panel.getByLabel("Select Selection limit 1", { exact: true }).check();
  await panel.getByLabel("Select Selection limit 2", { exact: true }).check();
  changedOnRead = rows[1].id; before = writes.length;
  await panel.getByRole("button", { name: "Review selected (2)", exact: true }).click();
  await panel.getByText("A selected practice has changed.", { exact: false }).waitFor();
  assert.equal(await preview.count(), 0, "A changed saved state never produces a batch approval form");
  assert.equal(writes.length, before, "Preview validation never publishes an item");

  rows.push(
    { ...rows[0], id: uuid(400), item_id: uuid(500), title: "Retired display fixture", state: "RETIRED" },
    { ...rows[0], id: uuid(401), item_id: uuid(501), title: "Unknown display fixture", state: "FUTURE_STATUS" },
  );
  await page.reload();
  await page.getByRole("button", { name: "Content", exact: true }).click();
  await page.getByRole("navigation", { name: "Content tools" }).getByRole("button", { name: "Writing imports", exact: true }).click();
  await panel.locator('.ui-status[data-state="RETIRED"]').waitFor();
  assert.equal(await panel.locator('.ui-status[data-state="RETIRED"]').textContent(), "Retired");
  const unknownBadge = panel.locator('.ui-status[data-state="FUTURE_STATUS"]');
  assert.equal(await unknownBadge.textContent(), "Future status");
  assert.equal(await unknownBadge.getAttribute("data-tone"), "neutral", "Unknown states cannot look successful");
  assert.ok(await panel.getByLabel("Select Unknown display fixture", { exact: true }).isDisabled());
  await checkPresentation(page);
  owner = false;
  await page.reload();
  await page.getByText("Limited administrative access", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Content", exact: true }).click();
  await page.getByRole("navigation", { name: "Content tools" }).getByRole("button", { name: "AI documents", exact: true }).click();
  await page.getByRole("region", { name: "Documents for AI" }).waitFor();
  assert.equal(await panel.count(), 0, "A legacy publisher cannot use owner-only publication");
  assert.equal(await page.getByRole("region", { name: "Documents for AI" }).count(), 1);
  assert.deepEqual(errors, []); assert.deepEqual(unexpected, []);
  console.log("PASS solo practice UI: 390/768/1440, two-task JSON preview, explicit import, full saved prompt, both confirmations without typed reason, version/CSRF, authoritative publication, unknown outcome recovery, publisher denial, multi-selection, fresh batch previews, confirmation reset, full/partial results no replay after ambiguous commit, 20-item bound, deselection and changed-state rejection.");
} finally {
  await context.unrouteAll({ behavior: "ignoreErrors" }); await context.close(); await browser.close(); server.close();
}
