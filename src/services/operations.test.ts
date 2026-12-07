import { test } from "node:test";
import assert from "node:assert/strict";
import { downloadLearningData, incidents, incidentAction } from "./operations";
import { startSessionRequests } from "./api";
const original = globalThis.fetch;
test("incident adapter preserves server page, version and single mutation", async () => {
  startSessionRequests();
  const calls: { url: string; init?: RequestInit }[] = [];
  const row = {
    id: "incident",
    version: 7,
    state: "OPEN" as const,
    service: "gateway",
    errorCode: "SERVICE_UNAVAILABLE",
    severity: "WARNING",
    occurrences: 2,
    lastSeen: "now",
  };
  globalThis.fetch = (async (url, init) => {
    calls.push({ url: String(url), init });
    return Response.json(
      String(url).endsWith("/csrf")
        ? { token: "synthetic", headerName: "X-XSRF-TOKEN" }
        : init?.method === "POST"
          ? row
          : { items: [row], nextCursor: "next" },
    );
  }) as typeof fetch;
  try {
    assert.equal((await incidents()).nextCursor, "next");
    await incidentAction(row, "acknowledge", "Synthetic review", "command");
    const mutations = calls.filter((c) => c.init?.method === "POST");
    assert.equal(mutations.length, 1);
    assert.equal(JSON.parse(String(mutations[0].init?.body)).expectedVersion, 7);
  } finally {
    globalThis.fetch = original;
  }
});
test("export rejects partial, foreign and oversized streams, accepts only complete receipt", async () => {
  startSessionRequests();
  const record = JSON.stringify({ service: "identity", data: { sub: "synthetic" } });
  let body = record + "\n";
  globalThis.fetch = (async () =>
    new Response(body, { headers: { "Content-Type": "application/x-ndjson" } })) as typeof fetch;
  try {
    await assert.rejects(downloadLearningData("request"), /incomplete/);
    body = record + '\n{"exportComplete":true,"requestId":"someone-else","records":1}\n';
    await assert.rejects(downloadLearningData("request"), /incomplete/);
    body = record + '\n{"exportComplete":true,"requestId":"request","records":1}\n';
    assert.equal(await (await downloadLearningData("request")).text(), body);
    body = "x".repeat(21000001);
    await assert.rejects(downloadLearningData("request"), /controlled large/);
  } finally {
    globalThis.fetch = original;
  }
});
