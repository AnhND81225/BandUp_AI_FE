import test from "node:test";
import assert from "node:assert/strict";
import {
  applyJobAction,
  normalizeSpendSeries,
  computeRowCost,
  copyTrace,
  parseWholeNumber,
  selectVisibleJob,
} from "./adminUtils";
import { INITIAL_AI_JOBS } from "../../data/mockAdminConsole";

test("cost uses separate input/output rates without rounding each token bucket", () => {
  assert.equal(computeRowCost(1_000_000, 500_000, 2.5, 10), 7.5);
  assert.equal(computeRowCost(0, 0, 2.5, 10), 0);
});

test("quota and budget values reject blank, fractional, unsafe and invalid numbers", () => {
  for (const value of ["", " ", "0", "-1", "1.5", "NaN", "Infinity", "9007199254740992"]) {
    assert.equal(parseWholeNumber(value), null, value);
  }
  assert.equal(parseWholeNumber(" 120 "), 120);
  assert.equal(parseWholeNumber("49", 50), null);
  assert.equal(parseWholeNumber("650", 50), 650);
});

test("job inspector stays within visible filter results and clears on no results", () => {
  const visible = INITIAL_AI_JOBS.filter((job) => job.status === "completed");
  const hidden = INITIAL_AI_JOBS.find((job) => job.status === "failed")!;
  assert.ok(visible.length > 0);
  assert.equal(selectVisibleJob(visible, hidden.id)?.id, visible[0].id);
  assert.equal(selectVisibleJob([], hidden.id), null);
  assert.equal(selectVisibleJob(visible, visible[0].id), visible[0]);
});

test("retry queues a failed job without inventing a completed response or usage", () => {
  const failed = INITIAL_AI_JOBS.find((job) => job.status === "failed")!;
  const next = applyJobAction(failed, "retry");
  assert.equal(next.status, "queued");
  assert.equal(next.outputTokens, failed.outputTokens);
  assert.equal(next.costUsd, failed.costUsd);
  assert.equal(next.errorDetail, undefined);
  assert.equal(failed.status, "failed");
});

test("cancel applies only to queued/running jobs and completed jobs cannot retry", () => {
  const job = INITIAL_AI_JOBS[0];
  for (const status of ["queued", "running"] as const) {
    assert.equal(applyJobAction({ ...job, status }, "cancel").status, "cancelled");
  }
  for (const status of ["completed", "failed", "cancelled"] as const) {
    const fixed = { ...job, status };
    assert.equal(applyJobAction(fixed, "cancel"), fixed);
  }
  const completed = { ...job, status: "completed" as const };
  assert.equal(applyJobAction(completed, "retry"), completed);
});

test("copy trace succeeds only after writing; missing or denied clipboard reports failure", async () => {
  let text = "";
  assert.equal(
    await copyTrace(
      { code: "TEST" },
      {
        writeText: async (value) => {
          text = value;
        },
      },
    ),
    true,
  );
  assert.deepEqual(JSON.parse(text), { code: "TEST" });
  assert.equal(await copyTrace({ code: "TEST" }), false);
  assert.equal(
    await copyTrace(
      {},
      {
        writeText: async () => {
          throw new Error("Denied");
        },
      },
    ),
    false,
  );
});

test("sample trend sums agree with the token/cost ledger and empty data is safe", () => {
  const totals = { inputTokens: 6_392_700, outputTokens: 2_163_600, totalCost: 13.95 };
  const points = normalizeSpendSeries(
    [
      { label: "A", inputTokensK: 100, outputTokensK: 40, costUsd: 3 },
      { label: "B", inputTokensK: 200, outputTokensK: 60, costUsd: 7 },
    ],
    totals,
  );
  assert.ok(
    Math.abs(points.reduce((sum, p) => sum + p.inputTokensK * 1000, 0) - totals.inputTokens) < 1e-6,
  );
  assert.ok(
    Math.abs(points.reduce((sum, p) => sum + p.outputTokensK * 1000, 0) - totals.outputTokens) <
      1e-6,
  );
  assert.ok(Math.abs(points.reduce((sum, p) => sum + p.costUsd, 0) - totals.totalCost) < 1e-9);
  assert.deepEqual(normalizeSpendSeries([], totals), []);
});
