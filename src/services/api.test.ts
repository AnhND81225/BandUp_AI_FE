import assert from "node:assert/strict";
import test from "node:test";
import { api, ApiError, startSessionRequests, stopSessionRequests } from "./api";

test("validation errors retain stable code, field errors, recovery and real HTTP status", async (t) => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    if (++calls === 1) return Response.json({ token: "test-csrf", headerName: "X-XSRF-TOKEN" });
    assert.equal(new Headers(init.headers).get("X-XSRF-TOKEN"), "test-csrf");
    return Response.json(
      {
        status: 422,
        code: "VALIDATION_FAILED",
        detail: "Correct the preference fields before saving.",
        action: "EDIT_PROFILE",
        retryable: false,
        traceId: "test-reference",
        fieldErrors: [{ field: "targetBand", code: "MAX_VALUE", message: "Must be at most 9." }],
      },
      { status: 422 },
    );
  });
  await assert.rejects(api("/profile/preferences", { method: "PATCH", body: "{}" }), (error) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.status, 422);
    assert.equal(error.problem.code, "VALIDATION_FAILED");
    assert.equal(error.problem.fieldErrors?.[0].field, "targetBand");
    assert.equal(error.problem.action, "EDIT_PROFILE");
    assert.equal(error.problem.traceId, "test-reference");
    assert.ok(error.message.includes("targetBand: Must be at most 9."));
    return true;
  });
  assert.equal(calls, 2);
});
test("network failure is not converted into a fictional HTTP response or retried", async (t) => {
  const failure = new TypeError("Network request interrupted");
  const mocked = t.mock.method(globalThis, "fetch", async () => {
    throw failure;
  });
  await assert.rejects(api("/profile/me"), (error) => error === failure);
  assert.equal(mocked.mock.callCount(), 1);
});
test("non-JSON server failure keeps status and safe recovery without dumping the body", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response("<html>private diagnostic</html>", { status: 503 }),
  );
  await assert.rejects(api("/profile/me"), (error) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.status, 503);
    assert.ok(error.message.includes("Check your connection"));
    assert.ok(!error.message.includes("private diagnostic"));
    return true;
  });
});

test("session expiry aborts protected requests and a new session gets a fresh controller", async (t) => {
  startSessionRequests();
  let signal: AbortSignal;
  t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    signal = init.signal!;
    return new Promise<Response>((_resolve, reject) =>
      signal.addEventListener("abort", () => reject(signal.reason), { once: true }),
    );
  });
  const pending = api("/profile/me");
  stopSessionRequests();
  await assert.rejects(pending, { name: "AbortError" });
  assert.equal(signal!.aborted, true);
  startSessionRequests();
});
