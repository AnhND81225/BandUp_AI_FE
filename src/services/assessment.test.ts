import assert from "node:assert/strict";
import test from "node:test";
import {
  byAttempt,
  evidenceSegments,
  retryAssessment,
  type Assessment,
  type Finding,
} from "./assessment";

test("UTF-16 highlights accept exact submitted spans and never drop or inject essay text", () => {
  const text = "😀 Many student goes <script>do not execute</script>.";
  const valid = { id: "finding", start: 8, end: 20, quote: "student goes" } as Finding;
  const parts = evidenceSegments(text, [
    valid,
    { ...valid, id: "overlap", start: 9 },
    { ...valid, id: "invalid", start: -1 },
    { ...valid, id: "stale", quote: "different" },
  ]);
  assert.equal(parts.map((p) => p.text).join(""), text);
  assert.equal(parts.filter((p) => p.findingId).length, 1);
  assert.equal(parts.find((p) => p.findingId)?.text, "student goes");
});
test("pending and uncalibrated assessment fields remain authoritative; retry uses job version and stable command key", async (t) => {
  let changed: RequestInit | undefined;
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    if (url.endsWith("/auth/csrf"))
      return Response.json({ token: "test-csrf", headerName: "X-XSRF-TOKEN" });
    if (init.method === "POST") {
      changed = init;
      return Response.json({ id: "next", status: "QUEUED" }, { status: 202 });
    }
    assert.ok(url.endsWith("/assessments/by-attempt/owned"));
    return Response.json({
      id: "assessment",
      status: "COMPLETED",
      feedback: { scoreEstimate: null },
      jobVersion: 7,
    });
  });
  const value = await byAttempt("owned");
  assert.equal(value.feedback?.scoreEstimate, null);
  await retryAssessment(value as Assessment, "stable-key", "Reviewed failure");
  assert.equal(new Headers(changed?.headers).get("Idempotency-Key"), "stable-key");
  assert.deepEqual(JSON.parse(String(changed?.body)), {
    expectedVersion: 7,
    reason: "Reviewed failure",
  });
});
