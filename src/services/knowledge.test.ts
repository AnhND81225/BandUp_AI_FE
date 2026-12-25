import assert from "node:assert/strict";
import test from "node:test";
import {
  previewRetrieval,
  knowledgePage,
  knowledgeDetail,
  knowledgeCommand,
  importKnowledge,
} from "./knowledge";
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

test("Retrieval rejects mismatched policy, invalid hits and inconsistent status without replay", async (t) => {
  const input = {
    synthetic: true,
    queryText: "Support a position",
    skillId: "writing.task2",
    track: "Academic",
    language: "en",
    policy: "exact-v1",
    targetIndex: null,
  };
  const hit = {
    chunkId: crypto.randomUUID(),
    documentVersionId: crypto.randomUUID(),
    label: "Rule",
    section: "Example",
    text: "Give a reason.",
    attribution: "Synthetic",
  };
  const response = {
    providerMode: "SIMULATED",
    status: "FOUND",
    policy: input.policy,
    callId: crypto.randomUUID(),
    retrievalMs: 0,
    accounting: {},
    hits: [hit],
  };
  let body: unknown = response;
  let previews = 0;
  t.mock.method(globalThis, "fetch", async (url: string) => {
    if (url.endsWith("/auth/csrf"))
      return Response.json({ token: "test-csrf", headerName: "X-CSRF-TOKEN" });
    assert.equal(url, "/api/v1/admin/content/rag/preview");
    previews++;
    return Response.json(body);
  });
  assert.deepEqual(await previewRetrieval(input), response);
  const invalid = [
    null,
    { policy: "hybrid-rrf-v1" },
    { retrievalMs: -1 },
    { status: "NO_CONTEXT" },
    { hits: [] },
    { hits: null },
    { hits: [null] },
    { hits: [{ ...hit, documentVersionId: "" }] },
  ];
  for (const patch of invalid) {
    body = patch ? { ...response, ...patch } : null;
    await assert.rejects(previewRetrieval(input), /could not be verified/);
  }
  assert.equal(previews, invalid.length + 1);
});
