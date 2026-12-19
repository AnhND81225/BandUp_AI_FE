import assert from "node:assert/strict";
import { fixture as common } from "./rounded-ui.mjs";
const keys = [];
let writingReads = 0;
export function fixture(request, url, profile) {
  const path = url.pathname;
  if (path === "/api/v1/content/items" ||
      (path === "/api/v1/practice/attempts" && url.searchParams.has("writingOnly"))) {
    writingReads++;
  }
  if (path === "/api/v1/profile/plans") {
    assert.equal(request.method(), "POST");
    assert.deepEqual(request.postDataJSON(), { minutes: 15, setupRevision: 3 });
    assert.equal(profile.revision, 3);
    assert.equal(request.headers()["x-csrf-token"], "synthetic-csrf");
    keys.push(request.headers()["idempotency-key"]);
    if (keys.length === 1) return { status: 503, body: { detail: "Simulated plan timeout" } };
  }
  if (path === "/api/v1/profile/vocabulary") return { body: { items: [], nextCursor: null } };
  if (path === "/api/v1/profile/vocabulary/stats")
    return { body: { total: 4, due: 1, recalled: 3, retained: 1, reviews: 4 } };
  const value = common(request, url);
  if (path === "/api/v1/profile/dashboard")
    value.body.coverage = [
      { skill: "WRITING", attempts: 1, independent: 0, lastActivity: "2026-12-14T10:00:00Z" },
    ];
  if (path === "/api/v1/practice/attempts" && url.searchParams.has("writingOnly"))
    value.body.push({
      ...value.body[0],
      id: "00000000-0000-4000-8000-000000000003",
      title: "Earlier draft",
    });
  if (path === "/api/v1/profile/dashboard")
    value.body.nextAction = { kind: "PLAN", reasonCode: "PLAN_REQUIRED" };
  return value;
}
export async function check(page, origin, artifacts) {
  const button = (name) => page.getByRole("button", { name, exact: true });
  await page.setViewportSize({ width: 390, height: 860 });
  await page.goto(origin + "/");
  await page.waitForURL("**/#onboarding");
  await button("English").waitFor();
  await page.screenshot({ path: artifacts + "/language.png" });
  await button("Tiếng Việt").click();
  await page.getByRole("alert").waitFor();
  assert.equal(await page.locator("html").getAttribute("lang"), "en");
  await button("Tiếng Việt").click();
  await page.getByLabel("Tên của bạn").fill("Minh");
  const selector = page.locator(".guide-setup select[aria-label]").first();
  await selector.selectOption("en");
  await page.getByRole("heading", { name: "What band are you aiming for?" }).waitFor();
  assert.equal(await page.locator("html").getAttribute("lang"), "en");
  await selector.selectOption("vi");
  assert.equal(await page.getByLabel("Tên của bạn").inputValue(), "Minh");
  await page.screenshot({ path: artifacts + "/setup-vi.png", fullPage: true });
  await button("Tiếp tục").click();
  await button("Tiếp tục").click();
  await button("15 phút").click();
  await button("Tạo buổi học").click();
  await page.getByText(/Đã lưu mục tiêu/).waitFor();
  await button("Thử lại").click();
  await page.waitForURL("**/#today");
  await page.getByRole("link", { name: "Mở từ vựng" }).click();
  await page.getByText("Thêm từ", { exact: true }).waitFor();
  assert.ok(keys[0]);
  assert.deepEqual(keys, [keys[0], keys[0]]);
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 920 });
    for (const [route, selector] of [
      ["learning-hub", "button[aria-label='Luyện viết']"],
      ["ai-studio", ".hub-tool"],
      ["knowledge-hub", ".hub-reference"],
    ]) {
      const before = writingReads;
      await page.goto(origin + "/#" + route);
      await page.locator(selector).first().waitFor();
      if (route === "learning-hub") {
        assert.equal(await page.locator(".hub-task, #writing-library").count(), 0);
        assert.equal(await page.getByText("Bài đã lưu", {exact:true}).count(), 0);
        assert.equal(writingReads, before);
        await button("Luyện viết").click();
        await page.locator(".hub-task").first().waitFor();
        assert.equal(await page.evaluate(() => document.activeElement.id), "writing-library");
        await button("Xem thêm 1 bài").click();
        assert.ok(writingReads >= before + 2);
        await page.getByText("Earlier draft").waitFor();
        await button("Thu gọn").click();
        assert.equal(await page.getByText("Earlier draft").count(), 0);
        if (width === 1440) {
          await page.screenshot({ path: artifacts + "/writing-library-vi.png", fullPage: true });
        }
        await page.getByRole("group", { name: "Chọn kỹ năng" })
          .getByRole("button", { name: "Tất cả", exact: true }).click();
        await button("Luyện viết").waitFor();
        assert.equal(await page.locator("#writing-library").count(), 0);
      }
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.allSettled(
          document
            .getAnimations()
            .filter((a) => a.effect.getTiming().iterations === 1)
            .map((a) => a.finished),
        );
      });
      assert.equal(await page.locator(".ui-coach-panel").count(), 0);
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        route + " overflow at " + width,
      );
      await page.screenshot({
        path: artifacts + "/" + route + "-vi-" + width + ".png",
        fullPage: true,
      });
    }
  }
  await page.locator(".hub-reference").first().click();
  await button("Quay lại").click();
  await page.locator(".hub-reference").first().waitFor();
  await page.getByRole("link", { name: "Từ vựng", exact: true }).click();
  await page.getByText("Thêm từ", { exact: true }).click();
  await page.getByLabel("Từ hoặc cụm từ").waitFor();
  const ipa = page.getByLabel("Phiên âm IPA");
  assert.equal(await ipa.isVisible(), false);
  await page.getByText("Thông tin bổ sung").click();
  await ipa.waitFor();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 1300 });
    async function capture(selector, name) {
      await page.locator(selector).waitFor();
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.allSettled(
          document
            .getAnimations()
            .filter((a) => a.effect.getTiming().iterations === 1)
            .map((a) => a.finished),
        );
      });
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        name + " " + width,
      );
      await page
        .locator(selector)
        .screenshot({ path: artifacts + "/" + name + "-" + width + ".png" });
    }
    await page.goto(origin + "/#my-progress");
    await capture(".skill-overview", "overview");
    assert.equal(await page.locator(".skill-options a").count(), 4);
    assert.equal(await page.locator(".skill-options img").count(), 4);
    assert.equal(await page.locator(".skill-options strong").count(), 1);
    await page.locator(".skill-overview summary").click();
    assert.equal(await page.locator(".skill-overview article:visible").count(), 4);
    assert.equal(await page.locator(".skill-overview time").count(), 1);
    await page.locator(".skill-overview summary").click();
    await page.locator(".skill-options a[href='#speaking-studio']").click();
    await page.locator(".speaking-recordings summary").first().click();
    await page.locator(".voice-clock").waitFor();
    await capture(".voice-workspace", "recorder");
    assert.ok(
      await page
        .locator(".voice-clock strong")
        .evaluate((el) => el.offsetHeight <= parseFloat(getComputedStyle(el).lineHeight) + 1),
    );
    await page.locator("#voice-session").selectOption("");
    await button("Xe buýt đêm").click();
    assert.match(await page.locator("#voice-topic").inputValue(), /hospital/);
    await capture(".voice-workspace", "scenarios");
  }
  console.log(
    "PASS M20 onboarding retry, plan identity, empty fallback, Vietnamese hubs and reference navigation",
  );
}
