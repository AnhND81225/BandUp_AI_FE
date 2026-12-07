import { NetworkError } from "./api";
import assert from "node:assert/strict";
import test from "node:test";
import { commandKey, lastAttemptKey, sendMessage, waitForJob } from "./ai";
test("unknown send outcome does not trigger another mutation and command intent stays owner-scoped", async (t) => {
  const saved = new Map<string, string>();
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => saved.get(key) || null,
      setItem: (key: string, value: string) => {
        saved.set(key, value);
      },
      removeItem: (key: string) => {
        saved.delete(key);
      },
      clear: () => saved.clear(),
      key: (i: number) => [...saved.keys()][i] || null,
      get length() {
        return saved.size;
      },
    },
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else Reflect.deleteProperty(globalThis, "localStorage");
  });
  const root = lastAttemptKey("owner:a"),
    body = "Question";
  const first = commandKey(root, body);
  assert.equal(commandKey(root, body), first);
  assert.notEqual(commandKey(lastAttemptKey("owner:b"), body), first);
  assert.notEqual(commandKey(root, "Different question"), first);
  let writes = 0;
  t.mock.method(globalThis, "fetch", async (url: string) => {
    if (url.endsWith("/auth/csrf"))
      return Response.json({ token: "test-csrf", headerName: "X-XSRF-TOKEN" });
    writes++;
    throw new TypeError("Network interrupted");
  });
  await assert.rejects(
    sendMessage("owned-thread", body, first),
    (error) =>
      error instanceof NetworkError && error.unknownOutcome && error.cause instanceof TypeError,
  );
  assert.equal(writes, 1);
});
test("failed/refused AI jobs stay failed; reading status never invokes a provider mutation", async (t) => {
  t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    assert.notEqual(init.method, "POST");
    return Response.json({
      id: "job",
      state: "REVIEW_NEEDED",
      errorCode: "AI_REFUSED",
      result: null,
    });
  });
  const job = await waitForJob("job", new AbortController().signal);
  assert.equal(job.state, "REVIEW_NEEDED");
  assert.equal(job.result, null);
});
