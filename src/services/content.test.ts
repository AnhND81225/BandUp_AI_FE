import assert from "node:assert/strict";
import test from "node:test";
import { catalog, catalogItem } from "./content";
import { ApiError } from "./api";

test("Catalog adapter uses exact published IDs and encoded filters without a mock fallback", async (t) => {
  let urls: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: string) => {
    urls.push(url);
    return Response.json({ items: [], nextCursor: null });
  });
  assert.deepEqual(
    await catalog({ track: "General Training", type: "WRITING_TASK_2", skill: "writing.task2" }),
    { items: [], nextCursor: null },
  );
  assert.equal(
    urls[0],
    "/api/v1/content/items?track=General+Training&type=WRITING_TASK_2&skill=writing.task2",
  );
  await catalogItem("a/b", "version?x");
  assert.equal(urls[1], "/api/v1/content/items/a%2Fb?versionId=version%3Fx");
});
test("Revoked or unavailable content stays unavailable instead of showing hardcoded prompts", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json(
      { code: "RESOURCE_NOT_FOUND", detail: "Content unavailable.", traceId: "content-test" },
      { status: 404 },
    ),
  );
  await assert.rejects(
    catalogItem("item", "revision"),
    (error) =>
      error instanceof ApiError && error.status === 404 && error.problem.traceId === "content-test",
  );
});
