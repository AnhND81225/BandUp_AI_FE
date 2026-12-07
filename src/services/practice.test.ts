import assert from "node:assert/strict";
import test from "node:test";
import { saveDraft, submitAttempt, startSession } from "./practice";
import { ApiError } from "./api";

test("Practice writes carry versions and stable idempotency while conflicts preserve server status", async (t) => {
  let sent: RequestInit | undefined;
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    if (url.endsWith("/auth/csrf"))
      return Response.json({ token: "test-csrf", headerName: "X-XSRF-TOKEN" });
    sent = init;
    return Response.json(
      {
        code: "PRACTICE_DRAFT_CONFLICT",
        detail: "Keep local text and review the latest draft.",
        traceId: "practice-test",
      },
      { status: 409 },
    );
  });
  await assert.rejects(
    saveDraft("id", "unsaved text", 3),
    (e) =>
      e instanceof ApiError && e.status === 409 && e.problem.code === "PRACTICE_DRAFT_CONFLICT",
  );
  assert.deepEqual(JSON.parse(String(sent?.body)), { text: "unsaved text", expectedRevision: 3 });
  await assert.rejects(submitAttempt("id", "stable-test-key", 4), ApiError);
  assert.equal(new Headers(sent?.headers).get("Idempotency-Key"), "stable-test-key");
  assert.deepEqual(JSON.parse(String(sent?.body)), { expectedRevision: 4 });
});
test("Session start never sends owner or fabricates assessment", async (t) => {
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    if (url.endsWith("/auth/csrf"))
      return Response.json({ token: "test-csrf", headerName: "X-XSRF-TOKEN" });
    assert.deepEqual(JSON.parse(String(init.body)), { mode: "GUIDED", track: "Academic" });
    return Response.json({ id: "session" });
  });
  assert.deepEqual(await startSession("fixed-key", "Academic"), { id: "session" });
});

test("recent writing stays owner-derived and never accepts an owner query parameter", async (t) => {
  const { recentWriting } = await import("./practice");
  t.mock.method(globalThis, "fetch", async (url: string) => {
    assert.equal(url, "/api/v1/practice/attempts?writingOnly=true&limit=10");
    return Response.json([]);
  });
  assert.deepEqual(await recentWriting(), []);
});
test("corrupt intent hints are repaired and valid unknown-outcome keys are reused", async (t) => {
  const { startKeys, submissionIntent } = await import("./practice");
  const saved = new Map<string, string>();
  const old = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => saved.set(key, value),
    },
  });
  t.after(() => {
    if (old) Object.defineProperty(globalThis, "localStorage", old);
    else Reflect.deleteProperty(globalThis, "localStorage");
  });
  saved.set("owner:start", "broken JSON");
  const first = startKeys("owner:start");
  assert.deepEqual(startKeys("owner:start"), first);
  saved.set("owner:submit", '{"key":"invalid","revision":1}');
  const intent = submissionIntent("owner:submit", 1);
  assert.deepEqual(submissionIntent("owner:submit", 1), intent);
  assert.notEqual(submissionIntent("owner:submit", 2).key, intent.key);
});
