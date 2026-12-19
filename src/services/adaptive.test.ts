import assert from "node:assert/strict";
import test from "node:test";
import {
  studyWeek,
  decodeAnswers,
  taskAction,
  independentAttempt,
  adaptiveSelectionKey,
  bankAttemptKey,
  type Plan,
  type Task,
} from "./adaptive";
import { api, ApiError, startSessionRequests } from "./api";
test("unanswered diagnostics remain blank; malformed saved forms never fabricate answers", () => {
  assert.deepEqual(decodeAnswers(""), { answers: {}, assisted: false, writing: "" });
  assert.deepEqual(
    decodeAnswers('{"answers":{"q1":0},"assisted":true,"writing":"saved writing"}'),
    { answers: { q1: 0 }, assisted: true, writing: "saved writing" },
  );
  assert.throws(() =>
    decodeAnswers('{"answers":{"q1":0},"writing":"missing assistance provenance"}'),
  );
  assert.throws(() => decodeAnswers('{"answers":null,"assisted":false,"writing":""}'));
  assert.throws(() => decodeAnswers('{"answers":{"q1":9},"assisted":false,"writing":""}'));
  assert.notEqual(adaptiveSelectionKey("alice"), adaptiveSelectionKey("bob"));
  assert.notEqual(bankAttemptKey("alice"), bankAttemptKey("bob"));
});
test("plan completion sends expected version and idempotency, never client mastery or pass flags", async () => {
  const original = globalThis.fetch;
  const requests: { url: string; init?: RequestInit }[] = [];
  startSessionRequests();
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    requests.push({ url, init });
    return Response.json(
      url.endsWith("/auth/csrf")
        ? { token: "csrf-test", headerName: "X-CSRF-TOKEN" }
        : { id: "plan", version: 4, tasks: [] },
    );
  };
  try {
    await taskAction(
      { id: "plan", version: 3 } as Plan,
      { id: "task" } as Task,
      "complete",
      "stable-key",
    );
    const request = requests.at(-1)!;
    assert.equal(request.url, "/api/v1/profile/plans/plan/tasks/task/complete");
    assert.deepEqual(JSON.parse(String(request.init?.body)), { expectedVersion: 3 });
    assert.equal(new Headers(request.init?.headers).get("Idempotency-Key"), "stable-key");
    assert.equal(new Headers(request.init?.headers).get("X-CSRF-TOKEN"), "csrf-test");
  } finally {
    globalThis.fetch = original;
  }
});
test("transfer creates independent practice without accepting an owner from the client", async () => {
  const original = globalThis.fetch;
  const requests: { url: string; body: unknown }[] = [];
  startSessionRequests();
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    if (url.endsWith("/auth/csrf"))
      return Response.json({ token: "csrf-test", headerName: "X-CSRF-TOKEN" });
    requests.push({ url, body: JSON.parse(String(init?.body)) });
    return Response.json({ id: url.endsWith("/sessions") ? "session" : "attempt" });
  };
  try {
    await independentAttempt("Academic", "content", "version", {
      session: "key1",
      attempt: "key2",
    });
    assert.deepEqual(
      requests.map((r) => r.body),
      [
        { mode: "INDEPENDENT", track: "Academic" },
        { sessionId: "session", contentId: "content", contentVersionId: "version" },
      ],
    );
  } finally {
    globalThis.fetch = original;
  }
});

test("rate-limit recovery exposes Retry-After without replaying a mutation", async () => {
  const original = globalThis.fetch;
  let writes = 0;
  startSessionRequests();
  globalThis.fetch = async (input) => {
    if (String(input).endsWith("/auth/csrf"))
      return Response.json({ token: "csrf-test", headerName: "X-CSRF-TOKEN" });
    writes++;
    return Response.json(
      { code: "REQUEST_RATE_LIMITED", detail: "Please wait." },
      { status: 429, headers: { "Retry-After": "12" } },
    );
  };
  try {
    await assert.rejects(
      api("/profile/plans", { method: "POST", body: "{}" }),
      (e: unknown) =>
        e instanceof ApiError && e.retryAfterSeconds === 12 && e.message.includes("12 seconds"),
    );
    assert.equal(writes, 1);
  } finally {
    globalThis.fetch = original;
  }
});

test("study week uses seven consecutive local dates even across a year boundary", () => {
  const row = (studyDate: string) => ({
    studyDate,
    submittedAttemptCount: 1,
    findingAttemptCount: 0,
    objectiveMeasuredAttemptCount: 0,
  });
  const trend = ["2027-01-03", "2027-01-02", "2027-01-01", "2026-12-27", "2026-12-26"].map(row);
  const week = studyWeek(
    {
      today: "2027-01-02",
      currentDays: 1,
      bestDays: 1,
      studyDays: 3,
      recentDates: ["2026-12-27", "2027-01-02"],
    },
    trend,
  );
  assert.deepEqual(week.days, [
    "2026-12-27",
    "2026-12-28",
    "2026-12-29",
    "2026-12-30",
    "2026-12-31",
    "2027-01-01",
    "2027-01-02",
  ]);
  assert.equal(week.total, 2);
  assert.deepEqual(week.summaries, [trend[1], trend[3]]);
  assert.deepEqual(studyWeek(undefined, trend).days, trend.map((item) => item.studyDate).reverse());
});

test("weekly totals require a single confirmed count for each study date", () => {
  const today = "2026-12-19";
  const activity = { today, currentDays: 1, bestDays: 1, studyDays: 1, recentDates: [today] };
  const row = {
    studyDate: today,
    submittedAttemptCount: 3,
    findingAttemptCount: 0,
    objectiveMeasuredAttemptCount: 0,
  };
  assert.equal(studyWeek(activity, [row]).total, 3);
  assert.equal(studyWeek(undefined, [row]).total, null);
  assert.equal(studyWeek(activity, []).total, null);
  assert.equal(studyWeek(activity, [row, row]).total, null);
  assert.equal(studyWeek(activity, [{ ...row, submittedAttemptCount: -1 }]).total, null);
});
