import assert from "node:assert/strict";
import { fixture as common } from "./rounded-ui.mjs";
let failed = false;
const rows = [
  "The changing coastline",
  "Daily routines",
  "Studying abroad",
  "Library opening hours",
  "Sustainable transport",
  "Urban gardening",
  "The history of maps",
  "Public transport",
  "Work and education",
  "Making a reservation",
  "The future of cities",
].map((title, i) => ({
  title,
  id: "version-" + i,
  item_id: "item-" + i,
  revision: i + 1,
  version: 1,
  track: i % 2 ? "General Training" : "Academic",
  type: ["READING", "LISTENING", "WRITING_TASK_2"][i % 3],
  state: ["PUBLISHED", "DRAFT", "IN_REVIEW", "APPROVED"][i % 4],
  author_id: "fixture",
}));
export function fixture(req, url) {
  if (url.pathname.startsWith("/api/v1/admin/content/")) {
    assert.equal(req.method(), "GET");
    if (url.pathname.endsWith("/items"))
      return failed ? { status: 503, body: { detail: "Library unavailable" } } : { body: rows };
    return common(req, url) ?? { body: [] };
  }
  return common(req, url);
}
export async function check(page, origin, artifacts) {
  await page.goto(origin + "/#admin");
  await page.getByRole("button", { name: "Content", exact: true }).click();
  const nav = page.getByRole("navigation", { name: "Content tools" });
  const tool = (name) => nav.getByRole("button", { name, exact: true });
  const lib = page.getByRole("region", { name: "Revision library" });
  await lib.getByText(rows[0].title).waitFor();
  assert.deepEqual(await lib.locator("dd").allTextContents(), ["11", "3", "3", "3"]);
  assert.equal(await tool("Writing imports").count(), 0);
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 1100 });
    await page.evaluate(() => document.fonts.ready);
    await nav.evaluate((e) =>
      window.scrollTo({ top: e.getBoundingClientRect().top + scrollY - 115, behavior: "instant" }),
    );
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    if (width > 320)
      await page.screenshot({
        path: artifacts + "/admin-content-" + width + ".png",
        animations: "disabled",
      });
  }
  await lib.getByRole("button", { name: "Show more" }).click();
  assert.equal(await lib.locator("li").count(), 11);
  await lib.getByLabel("Search by title").fill(" COAST ");
  await lib.getByLabel("Content type").selectOption("READING");
  await lib.getByLabel("Exam track").selectOption("Academic");
  await lib.getByLabel("Revision status").selectOption("DRAFT");
  await lib.getByText("No matching revisions").waitFor();
  await lib.getByLabel("Revision status").selectOption("PUBLISHED");
  assert.equal(await lib.locator("li").count(), 1);
  await lib.getByRole("button", { name: /Manage The changing/ }).press("Enter");
  await page.locator("#revision-version-0:focus").waitFor();
  await page.getByRole("button", { name: "New passage" }).click();
  const title = page.getByRole("region", { name: "Reading bank" }).locator('[name="title"]');
  await title.fill("Unsaved draft");
  await tool("Library").click();
  assert.equal(await lib.locator("li").count(), 1);
  await tool("Reading").click();
  assert.equal(await title.inputValue(), "Unsaved draft");
  await tool("Library").click();
  await lib.getByRole("button", { name: "Clear filters" }).click();
  await lib.getByRole("button", { name: /Manage Studying/ }).click();
  await page.locator("#revision-version-2:focus").waitFor();
  await page.getByText("Advanced content workflows", { exact: true }).click();
  await lib.getByLabel("Search by title").fill("coast");
  failed = true;
  const refresh = page.getByRole("button", { name: "Refresh library" });
  await refresh.click();
  await page.getByRole("alert").filter({ hasText: "Library unavailable" }).first().waitFor();
  assert.equal(await lib.count(), 0);
  failed = false;
  await refresh.click();
  await lib.getByText(rows[0].title).waitFor();
  assert.equal(await lib.locator("li").count(), 1);
  await page.getByRole("combobox", { name: "Language", exact: true }).selectOption("vi");
  const vietnamese = page.getByRole("region", { name: "Thư viện phiên bản" });
  await vietnamese.getByText(rows[0].title).waitFor();
  assert.equal(await vietnamese.getByLabel("Tìm theo tiêu đề").inputValue(), "coast");
  await page.setViewportSize({ width: 1440, height: 980 });
  await page
    .getByRole("navigation", { name: "Công cụ nội dung" })
    .evaluate((e) =>
      window.scrollTo({ top: e.getBoundingClientRect().top + scrollY - 115, behavior: "instant" }),
    );
  await page.screenshot({ path: artifacts + "/admin-content-vi.png", animations: "disabled" });
  console.log(
    "PASS Admin library filters, paging, grants, revision focus, preserved edits, retry and responsive layout",
  );
}
