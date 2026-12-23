import assert from "node:assert/strict";
import test from "node:test";
import {
  attemptLink,
  latestAttempts,
  libraryPage,
  libraryHistory,
  type LibraryItem,
} from "./library";
import type { AttemptSummary } from "./practice";
const signal = new AbortController().signal;
const draft: AttemptSummary = {
  id: "00000000-0000-4000-8000-000000000051",
  state: "DRAFT",
  revision: 1,
  startedAt: "2026-01-01",
  submittedAt: null,
  title: "Draft",
  contentId: "task",
  contentVersionId: "v1",
  contentType: "WRITING_TASK_1",
  mode: "GUIDED",
  track: "Academic",
};
test("Latest attempt stays on its original revision and skill route", () => {
  const latest = latestAttempts([draft, { ...draft, id: "earlier", state: "SUBMITTED" }]);
  assert.equal(latest.get("v1")?.id, "00000000-0000-4000-8000-000000000051");
  assert.equal(latest.has("v2"), false);
  assert.equal(attemptLink(draft), "#writing-task1?attempt=00000000-0000-4000-8000-000000000051");
  assert.equal(
    attemptLink({ ...draft, state: "SUBMITTED" }),
    "#assessment?attempt=00000000-0000-4000-8000-000000000051",
  );
  assert.equal(
    attemptLink({ ...draft, state: "SUBMITTED", contentType: "LISTENING" }),
    "#listening-studio?attempt=00000000-0000-4000-8000-000000000051",
  );
});
test("Owner history rejects a repeated cursor instead of reporting false progress", async (t) => {
  t.mock.method(globalThis, "fetch", async (url: string) => {
    assert.match(url, /writingOnly=true/);
    return Response.json(Array(50).fill(draft));
  });
  await assert.rejects(libraryHistory(true, signal), /History unavailable/);
});
test("Progress spans catalog pages and retains the last displayed version as cursor", async (t) => {
  let reads = 0;
  t.mock.method(globalThis, "fetch", async (url: string) => {
    const params = new URL(url, "https://example.test").searchParams;
    assert.equal(params.get("q"), "parks & city");
    assert.equal(params.get("difficulty"), "Hard");
    assert.equal(params.has("state"), false);
    assert.equal(params.get("cursor"), reads ? "v1" : null);
    const versions = reads++ ? [2, 3, 4, 5, 6, 7, 8, 9, 10] : [1];
    return Response.json({
      items: versions.map((n) => ({
        versionId: "v" + n,
        type: "WRITING_TASK_1",
        track: "Academic",
      })),
      nextCursor: reads === 1 ? "v1" : null,
    });
  });
  const result = await libraryPage(
    {
      type: "WRITING_TASK_1",
      track: "Academic",
      q: "parks & city",
      difficulty: "Hard",
      state: "NEW",
    },
    "",
    latestAttempts([draft]),
    (v) => v as LibraryItem,
    signal,
  );
  assert.equal(result.items.length, 8);
  assert.equal(result.items[0].versionId, "v2");
  assert.equal(result.next, "v9");
});
