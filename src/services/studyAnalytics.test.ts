import assert from "node:assert/strict";
import test from "node:test";
import { dashboard } from "./adaptive";
import { studyAnalytics } from "./studyAnalytics";

const today = "2024-03-01";
const dates = Array.from({ length: 60 }, (_, i) => ({
  studyDate: new Date(Date.UTC(2024, 2, 1 - 59 + i)).toISOString().slice(0, 10),
  seconds: 0,
}));
test("comparison uses adjacent local dates including leap day, goal uses exact seconds", () => {
  const history = structuredClone(dates);
  history[0].seconds = 100;
  history[29].seconds = 10;
  history[52].seconds = 1;
  history[58].seconds = 1799;
  history[59].seconds = 1800;
  const week = studyAnalytics(today, history, 7, 30);
  assert.equal(week?.previous, 1);
  assert.equal(week?.total, 3599);
  assert.equal(week?.average, 514);
  assert.equal(week?.active, 2);
  assert.equal(week?.goalDays, 1);
  const month = studyAnalytics(today, history, 30);
  assert.equal(month?.previous, 110);
  assert.equal(month?.average, 120);
  assert.equal(month?.goalDays, null);
});
test("shorter histories distinguish missing comparisons from zero", () => {
  assert.equal(studyAnalytics(today, dates.slice(-7), 7)?.previous, null);
  assert.equal(studyAnalytics(today, dates.slice(-7), 30), null);
  assert.equal(studyAnalytics(today, dates.slice(-30), 30)?.previous, null);
  assert.equal(studyAnalytics(today, dates, 30)?.previous, 0);
});
test("invalid dates, gaps and invalid seconds never produce totals", () => {
  for (const history of [
    undefined,
    dates.slice(1),
    dates.slice(0, 7),
    [...dates].reverse(),
    [dates[1], ...dates.slice(1)],
    ...[-1, 1.5, NaN, Number.MAX_SAFE_INTEGER + 1].map((seconds) => [
      ...dates.slice(0, -1),
      { studyDate: today, seconds },
    ]),
  ]) {
    assert.equal(studyAnalytics(today, history, 7), null);
  }
  assert.equal(studyAnalytics(undefined, dates, 7), null);
  assert.equal(studyAnalytics("2024-02-30", dates, 7), null);
});
test("dashboard requests preserve default and plan URLs", async (t) => {
  const urls: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: string) => {
    urls.push(String(url));
    return Response.json({});
  });
  await dashboard();
  await dashboard(undefined, 30);
  await dashboard(undefined, 15, 60);
  assert.deepEqual(
    urls,
    ["", "?minutes=30", "?studyDays=60"].map((query) => "/api/v1/profile/dashboard" + query),
  );
});
