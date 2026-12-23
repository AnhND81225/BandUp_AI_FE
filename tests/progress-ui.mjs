import assert from "node:assert/strict";
import { fixture as common } from "./rounded-ui.mjs";
let reads = 0,
  invalid = false;
export function fixture(request, url) {
  const data = common(request, url);
  if (url.pathname === "/api/v1/profile/dashboard") {
    assert.equal(url.searchParams.get("studyDays"), "60");
    reads++;
    data.body.activity = {
      today: "2026-12-14",
      recentDates: [],
      studyDays: 0,
      currentDays: 0,
      bestDays: 0,
    };
    data.body.roadmap = { dailyMinutes: 30 };
    data.body.studyTime = Array.from({ length: 60 }, (_, i) => ({
      studyDate: new Date(Date.UTC(2026, 11, 14 - 59 + i)).toISOString().slice(0, 10),
      seconds: (i < 30 ? 10 : (i % 5) * 15) * 60,
    }));
    if (invalid) data.body.studyTime[0] = data.body.studyTime[1];
  }
  return data;
}
export async function check(page, origin, artifacts) {
  await page.setViewportSize({ width: 1440, height: 1050 });
  await page.goto(origin + "/#my-progress");
  const chart = page.getByRole("region", { name: "Active study time" });
  const btn = (n) => chart.getByRole("button", { name: n + " days", exact: true });
  await btn(7).waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: artifacts + "/progress-overview.png", animations: "disabled" });
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 1050 });
    for (const range of [7, 30]) {
      await btn(range).press("Enter");
      const month = range === 30;
      await chart.locator(month ? ".study-calendar" : ".study-time-days").waitFor();
      assert.equal(
        await chart.locator(month ? ".study-calendar button" : ".study-time-days button").count(),
        range,
      );
      assert.equal(
        await chart.locator(".analytics-total strong").innerText(),
        month ? "15 h" : "4 h 15 min",
      );
      assert.deepEqual(
        await chart.locator(".analytics-stats dd").allTextContents(),
        month ? ["24/30", "30 min", "18/30"] : ["6/7", "36 min 26 s", "5/7"],
      );
      assert.equal(
        await chart.locator(".analytics-comparison").innerText(),
        month ? "+10 h vs 30 previous days" : "+1 h vs 7 previous days",
      );
      await chart.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
      assert.ok(
        await chart.evaluate(
          (e) =>
            e.scrollWidth <= e.clientWidth + 1 &&
            document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await page.mouse.move(0, 0);
      await btn(range).blur();
      await chart.screenshot({
        path: artifacts + "/progress-" + range + "-" + width + ".png",
        animations: "disabled",
      });
      await chart.getByRole("button", { name: "13 Dec, 45 min", exact: true }).click();
      assert.equal(await chart.getByRole("status").innerText(), "13 Dec · 45 min");
    }
  }
  assert.equal(reads, 1);
  invalid = true;
  await page.reload();
  await chart.getByText("Study time unavailable.").waitFor();
  console.log(
    "PASS Progress periods, keyboard, totals, comparisons, goals, responsive calendar and invalid dates",
  );
}
