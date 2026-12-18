import test from "node:test";
import assert from "node:assert/strict";
import type { Dashboard, Plan, Task } from "./adaptive";
import { recommendation, type NextAction } from "./nextAction";

const plan = { id: "plan", version: 3 } as Plan;
const active = { id: "task", state: "ACTIVE", attemptId: "attempt" } as Task;
const resume: NextAction = {
  kind: "RESUME",
  taskId: "task",
  planId: "plan",
  planVersion: 3,
  attemptId: "attempt",
  reasonCode: "ACTIVE_TASK",
};
function record(nextAction?: NextAction, status = "CURRENT_AS_OF") {
  return { projection: { status }, nextAction } as Dashboard;
}
test("use the owned plan revision and exact attempt even with stale evidence", () => {
  assert.equal(recommendation(record(resume, "PROJECTION_PENDING"), plan, active), "assigned");
  for (const change of [
    { taskId: "other" },
    { attemptId: "other" },
    { planVersion: 2 },
    { planId: "other" },
  ])
    assert.equal(recommendation(record({ ...resume, ...change }), plan, active), "refresh");
  assert.equal(recommendation(record(resume), plan), "refresh");
});
test("schedule, stale evidence, untrusted destinations and legacy dashboard", () => {
  const words: NextAction = { kind: "REVIEW_WORDS", dueCount: 3, reasonCode: "WORDS_DUE" };
  const step = recommendation(record(words), plan);
  assert.ok(typeof step === "object" && step.href === "#knowledge-hub?study=due");
  assert.equal(recommendation(record(words), plan, active), "refresh");
  assert.equal(recommendation(record(words, "ASSESSMENT_INCOMPLETE"), plan), "refresh");
  assert.equal(
    recommendation(
      record({ kind: "STUDIO", skillId: "../other", reasonCode: "COVERAGE_PRACTICE" }),
      plan,
    ),
    "refresh",
  );
  assert.equal(recommendation(record(), plan), "legacy");
});
