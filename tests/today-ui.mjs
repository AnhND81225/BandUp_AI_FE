import assert from "node:assert/strict";
import { fixture as common } from "./rounded-ui.mjs";
import { checkPresentation } from "./presentation-checks.mjs";

let mode = "normal";
let reads = 0;
export function fixture(request, url) {
  if (url.pathname === "/api/v1/practice/attempts") {
    reads++;
    if (mode === "offline") return { status: 503, body: { detail: "History unavailable" } };
  }
  if (mode === "exam" && url.pathname === "/api/v1/practice/exams") {
    return { body: [{ state: "ACTIVE" }] };
  }
  const response = common(request, url);
  if (url.pathname === "/api/v1/profile/dashboard") response.body.scheduledWords = 12;
  return response;
}
export async function check(page, origin, artifacts) {
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.goto(origin + "/#today");
  const list = page.locator(".today-recommendations");
  await list.locator("li").nth(2).waitFor();
  const canvas = page.locator(".study-mission .home-model canvas");
  await canvas.waitFor();
  await page.getByText("12 cards due", { exact: true }).waitFor();
  assert.ok(await canvas.evaluate((el) => el.width > 0 && !!el.getContext("webgl2")));
  await page.locator(".study-mission .home-model").press("Enter");
  await page.locator(".study-mission .home-model").blur();
  await page.evaluate(() => document.fonts.ready);
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 1100 });
    await page.waitForTimeout(400);
    await checkPresentation(page);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.screenshot({ path: artifacts + "/today-home-" + width + ".png", fullPage: true });
  }
  await list.getByRole("link", { name: "Explore all practice" }).click();
  await page.getByRole("button", { name: "Open Reading", exact: true }).waitFor();
  mode = "offline";
  await page.goto(origin + "/#today");
  await list.getByText("Could not load unfinished practice.").waitFor();
  assert.equal(await list.locator("li").count(), 1);
  const before = reads;
  mode = "exam";
  await page.reload();
  await page.getByText("Exam in progress", { exact: true }).waitFor();
  assert.equal(await list.count(), 0);
  assert.equal(reads, before);
  console.log(
    "PASS Today WebGL mascot, responsive recommendations, practice link, unavailable history and exam priority",
  );
}
