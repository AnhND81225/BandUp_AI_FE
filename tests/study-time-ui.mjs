import assert from "node:assert/strict";
import { fixture as study } from "./m10e-ui.mjs";

let incomplete = false;
export function fixture(request, url) {
  const data = study(request, url);
  if (url.pathname === "/api/v1/profile/dashboard") {
    data.body.activity = {
      today: "2026-12-11",
      recentDates: [],
      studyDays: 0,
      currentDays: 0,
      bestDays: 0,
    };
    data.body.studyTime = [0, 90, 0, 0, 3600, 0, 15].map((seconds, i) => ({
      studyDate: "2026-12-" + String(5 + i).padStart(2, "0"),
      seconds,
    }));
    if (incomplete) data.body.studyTime.pop();
  }
  return data;
}

export async function check(page, origin, artifacts) {
  const endpoint = "**/api/v1/profile/study-time";
  const pulses = [];
  let reject = false,
    offline = false;
  await page.route(endpoint, async (route) => {
    const req = route.request();
    assert.equal(req.method(), "POST");
    assert.equal(req.headers()["x-csrf-token"], "synthetic-csrf");
    const pulseId = crypto.randomUUID();
    pulses.push({ body: req.postDataJSON(), pulseId });
    if (offline) return route.abort("internetdisconnected");
    await route.fulfill(
      reject ? { status: 409, json: { detail: "Stale pulse" } } : { json: { pulseId } },
    );
  });
  async function expectPulse(action) {
    const response = page.waitForResponse(endpoint);
    await action();
    await (await response).finished();
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve())));
  }
  await page.clock.install();
  await page.goto(origin + "/#knowledge-hub?study=words");
  const flip = page.getByRole("button", { name: "Flip flashcard" });
  await flip.waitFor();
  await page.clock.fastForward(30000);
  assert.equal(pulses.length, 0);
  await expectPulse(() => flip.press("Enter"));
  assert.deepEqual(pulses[0].body, {});
  await expectPulse(() => page.clock.fastForward(15000));
  assert.deepEqual(pulses[1].body, { previous: pulses[0].pulseId });
  await expectPulse(() => page.evaluate(() => window.dispatchEvent(new Event("blur"))));
  assert.deepEqual(pulses[2].body, { previous: pulses[1].pulseId });
  await page.clock.fastForward(90000);
  assert.equal(pulses.length, 3);
  await expectPulse(() => flip.click());
  assert.deepEqual(pulses[3].body, {});
  await page.clock.fastForward(90000);
  assert.equal(pulses.length, 4);
  reject = true;
  await expectPulse(() => flip.click());
  await page.clock.fastForward(30000);
  assert.equal(pulses.length, 5);
  await page.getByText("protection", { exact: true }).waitFor();
  reject = false;
  await expectPulse(() => flip.click());
  assert.deepEqual(pulses[5].body, {});
  offline = true;
  const failure = page.waitForEvent("requestfailed", {
    predicate: (req) => req.url().endsWith("/profile/study-time"),
  });
  await page.clock.fastForward(15000);
  await failure;
  assert.deepEqual(pulses[6].body, { previous: pulses[5].pulseId });
  await page.clock.fastForward(45000);
  assert.equal(pulses.length, 7);
  offline = false;
  await expectPulse(() => flip.click());
  assert.deepEqual(pulses[7].body, {});
  await page.getByText("protection", { exact: true }).waitFor();
  await expectPulse(() => page.goto(origin + "/#my-progress"));
  assert.deepEqual(pulses[8].body, { previous: pulses[7].pulseId });
  const chart = page.getByRole("region", { name: "Active study time" });
  await chart.getByText("1 h 1 min 45 s", { exact: true }).waitFor();
  assert.equal(await chart.getByRole("button").count(), 7);
  await chart.getByRole("button", { name: "6 Dec, 1 min 30 s" }).press("Enter");
  await chart.getByText("6 Dec · 1 min 30 s").waitFor();
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(await chart.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
    await chart.screenshot({
      animations: "disabled",
      path: artifacts + "/study-time-" + width + ".png",
    });
  }
  await page.clock.fastForward(30000);
  assert.equal(pulses.length, 9);
  incomplete = true;
  await page.getByRole("button", { name: "Refresh", exact: true }).click();
  await chart.getByText("Study time unavailable.").waitFor();
  assert.equal(await chart.getByRole("button").count(), 0);
  console.log(
    "PASS Study pulses, CSRF, blur, idle, stale and offline recovery, week totals, keyboard, missing data and responsive chart",
  );
}
