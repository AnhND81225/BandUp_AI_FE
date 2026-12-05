import assert from "node:assert/strict";
import test from "node:test";
import { knowledgePage, knowledgeDetail, knowledgeCommand, importKnowledge } from "./knowledge";
import { ApiError } from "./api";

test("Knowledge library encodes filters, cursors and exact document IDs", async (t) => {
  const urls: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: string) => {
    urls.push(url);
    return Response.json({ items: [], nextCursor: null });
  });
  assert.deepEqual(
    await knowledgePage({
      track: "General Training",
      skill: "grammar.agreement",
      query: "plural subject",
      cursor: "a/b",
    }),
    { items: [], nextCursor: null },
  );
  assert.equal(
    urls[0],
    "/api/v1/content/knowledge?track=General+Training&skill=grammar.agreement&query=plural+subject&cursor=a%2Fb",
  );
  await knowledgeDetail("document/with?query");
  assert.equal(urls[1], "/api/v1/content/knowledge/document%2Fwith%3Fquery");
});
test("Knowledge revocation and disabled providers remain visible failures", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json(
      { code: "RESOURCE_NOT_FOUND", detail: "Knowledge is no longer allowed." },
      { status: 404 },
    ),
  );
  await assert.rejects(
    knowledgeDetail("revoked"),
    (error) =>
      error instanceof ApiError &&
      error.status === 404 &&
      error.problem.code === "RESOURCE_NOT_FOUND",
  );
});
test("RAG mutations carry CSRF and one idempotency key without hidden retry", async (t) => {
  const requests: Array<{ url: string; init?: RequestInit }> = [];
  t.mock.method(globalThis, "fetch", async (url: string, init?: RequestInit) => {
    requests.push({ url, init });
    return url.endsWith("/auth/csrf")
      ? Response.json({ token: "test-csrf", headerName: "X-CSRF-TOKEN" })
      : Response.json(
          { code: "RAG_QUALITY_GATE_BLOCKED", detail: "Reviewed real-provider report required." },
          { status: 409 },
        );
  });
  await assert.rejects(
    knowledgeCommand("/rag/policies/hybrid-rrf-v1/activate", {
      expectedVersion: 0,
      reason: "test",
    }),
    (error) => error instanceof ApiError && error.problem.code === "RAG_QUALITY_GATE_BLOCKED",
  );
  assert.equal(requests.length, 2);
  assert.equal(requests[1].url, "/api/v1/admin/content/rag/policies/hybrid-rrf-v1/activate");
  const headers = new Headers(requests[1].init?.headers);
  assert.equal(headers.get("X-CSRF-TOKEN"), "test-csrf");
  assert.match(headers.get("Idempotency-Key") ?? "", /^[0-9a-f-]{36}$/);
});
test("Import rejects unsupported/oversized files before any authenticated request", async (t) => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return Response.json({});
  });
  const metadata = {
    sourceId: "source",
    title: "Rule",
    objective: "Explain",
    skillId: "grammar.agreement",
    track: "Academic",
    language: "en",
    reviewerId: "reviewer",
  };
  await assert.rejects(importKnowledge(metadata, new File(["test"], "script.exe")), /TXT/);
  await assert.rejects(
    importKnowledge(metadata, new File([new Uint8Array(5 * 1024 * 1024 + 1)], "large.pdf")),
    /5MB/,
  );
  assert.equal(calls, 0);
});
test("Import sends immutable draft metadata and file bytes without server path access", async (t) => {
  let body: Record<string, unknown> | null = null;
  t.mock.method(globalThis, "fetch", async (url: string, init?: RequestInit) => {
    if (url.endsWith("/auth/csrf"))
      return Response.json({ token: "csrf", headerName: "X-CSRF-TOKEN" });
    body = JSON.parse(String(init?.body));
    return Response.json({ state: "DRAFT", duplicate: false });
  });
  const metadata = {
    sourceId: "source",
    title: "Rule",
    objective: "Explain",
    skillId: "grammar.agreement",
    track: "Academic",
    language: "en",
    reviewerId: "reviewer",
  };
  await importKnowledge(metadata, new File(["# Rule\n\nStudents go."], "rule.md"));
  assert.deepEqual(body, { metadata, format: "md", base64: btoa("# Rule\n\nStudents go.") });
});
