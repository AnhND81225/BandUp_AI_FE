import assert from "node:assert/strict";
import test from "node:test";
import { api, ApiError, NetworkError, startSessionRequests, stopSessionRequests } from "./api";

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
  await assert.rejects(
    api("/profile/me"),
    (error) =>
      error instanceof NetworkError &&
      error.cause === failure &&
      !(error instanceof ApiError) &&
      !error.unknownOutcome,
  );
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

test("transient GET retries once, retains correlation and respects long Retry-After without replaying mutations", async (t) => {
  let calls = 0;
  const ids: string[] = [];
  t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    calls++;
    ids.push(new Headers(init.headers).get("X-Request-ID")!);
    return calls === 1
      ? Response.json({}, { status: 503, headers: { "Retry-After": "0" } })
      : Response.json({ ok: true });
  });
  assert.deepEqual(await api("/profile/me"), { ok: true });
  assert.equal(calls, 2);
  assert.equal(ids[0], ids[1]);
  assert.match(ids[0], /^[0-9a-f-]{36}$/);
  calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return Response.json(
      { detail: "Wait for quota reset." },
      { status: 429, headers: { "Retry-After": "60" } },
    );
  });
  await assert.rejects(
    api("/content/items"),
    (error) => error instanceof ApiError && error.retryAfterSeconds === 60,
  );
  assert.equal(calls, 1);
  calls = 0;
  t.mock.method(globalThis, "fetch", async (url: string) => {
    calls++;
    return url.endsWith("/auth/csrf")
      ? Response.json({ token: "csrf", headerName: "X-CSRF-TOKEN" })
      : Response.json(
          { detail: "Saved state must be checked." },
          { status: 503, headers: { "Retry-After": "0" } },
        );
  });
  await assert.rejects(
    api("/practice/attempts/owned/submit", { method: "POST", body: "{}" }),
    (error) => error instanceof ApiError && error.status === 503,
  );
  assert.equal(calls, 2);
});
test("HTTP error references use safe returned trace/header values without exposing raw non-JSON diagnostics", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response("<secret-internal-body>", {
        status: 500,
        headers: { "X-Request-ID": "real-reference-123" },
      }),
  );
  await assert.rejects(
    api("/profile/me"),
    (error) =>
      error instanceof ApiError &&
      error.message.includes("real-reference-123") &&
      !error.message.includes("secret-internal-body"),
  );
});
test("a cancelled bounded read backoff makes no second request", async (t) => {
  let calls = 0;
  const abort = new AbortController();
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    setTimeout(() => abort.abort(), 10);
    return Response.json({}, { status: 503 });
  });
  await assert.rejects(api("/profile/me", { signal: abort.signal }), { name: "AbortError" });
  assert.equal(calls, 1);
});

test("a native request deadline reports TIMEOUT without fabricating HTTP or replaying a change", async (t) => {
  const nativeTimeout = AbortSignal.timeout.bind(AbortSignal);
  t.mock.method(AbortSignal, "timeout", (milliseconds: number) => {
    assert.equal(milliseconds, 15000);
    return nativeTimeout(1);
  });
  let calls = 0;
  t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    calls++;
    // Keep the event loop alive while the real native deadline expires.
    await new Promise((resolve) => setTimeout(resolve, 10));
    init.signal!.throwIfAborted();
    return Response.json({});
  });
  await assert.rejects(
    api("/profile/preferences", { method: "PATCH", body: "{}" }),
    (error) =>
      error instanceof NetworkError &&
      error.kind === "TIMEOUT" &&
      error.unknownOutcome &&
      !(error instanceof ApiError),
  );
  assert.equal(calls, 1);
});

test("overlapping study and submit requests establish one CSRF cookie without replay", async (t) => {
  let cookie = "";
  let issued = 0;
  const writes: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    if (url === "/api/v1/auth/csrf") {
      const token = cookie || "fresh-" + ++issued;
      await Promise.resolve();
      cookie = token;
      return Response.json({ token, headerName: "X-XSRF-TOKEN" });
    }
    writes.push(url);
    const valid = new Headers(init.headers).get("X-XSRF-TOKEN") === cookie;
    return Response.json({}, { status: valid ? 200 : 403 });
  });
  await Promise.all([
    api("/profile/study-time", { method: "POST" }),
    api("/practice/attempts/example/submit", { method: "POST" }),
  ]);
  assert.equal(issued, 1);
  assert.deepEqual(writes.sort(), [
    "/api/v1/practice/attempts/example/submit",
    "/api/v1/profile/study-time",
  ]);
});

test("a failed CSRF read releases the queue and a cancelled write stays cancelled", async (t) => {
  let reads = 0;
  const writes: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: string) => {
    if (url === "/api/v1/auth/csrf") {
      if (++reads === 1) throw new TypeError("connection lost");
      return Response.json({ token: "ready", headerName: "X-XSRF-TOKEN" });
    }
    writes.push(url);
    return Response.json({});
  });
  const controller = new AbortController();
  const failed = api("/profile/study-time", { method: "POST" });
  const cancelled = api("/practice/attempts", { method: "POST", signal: controller.signal });
  controller.abort();
  const next = api("/profile/preferences", { method: "PATCH" });
  await Promise.all([
    assert.rejects(failed, NetworkError),
    assert.rejects(cancelled, { name: "AbortError" }),
    next,
  ]);
  assert.equal(reads, 2);
  assert.deepEqual(writes, ["/api/v1/profile/preferences"]);
});
