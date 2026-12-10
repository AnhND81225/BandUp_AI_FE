import assert from "node:assert/strict";
import test from "node:test";
import { loadAdminPermissions } from "./admin";
import { ApiError } from "./api";

test("Admin access uses only the server snapshot and fails closed on denial or malformed grants", async (t) => {
  let response = Response.json({
    roles: ["AI_VIEWER"],
    permissions: ["admin:access", "ai:usage:read"],
  });
  t.mock.method(globalThis, "fetch", async (url: string) => {
    assert.equal(url, "/api/v1/admin/me/permissions");
    return response;
  });
  assert.deepEqual((await loadAdminPermissions()).roles, ["AI_VIEWER"]);
  response = Response.json({ status: 403, code: "ACCESS_DENIED" }, { status: 403 });
  await assert.rejects(
    loadAdminPermissions(),
    (error) => error instanceof ApiError && error.status === 403,
  );
  response = Response.json({ roles: ["ADMIN"], permissions: [] });
  await assert.rejects(loadAdminPermissions(), /could not be verified/);
});

test("Usage charts share one range, retain unknown costs and reject malformed series", async (t) => {
  const { loadAdminUsage } = await import("./admin");
  const from = new Date("2026-12-01T00:00:00Z"),
    to = new Date("2026-12-08T00:00:00Z");
  const summary = {
    requests: 2,
    inputTokens: 100,
    outputTokens: 20,
    audioRequests: 0,
    audioSeconds: null,
    unknownAudioRequests: 0,
    unknownUsageRequests: 1,
    simulatedRequests: 0,
    unknownCostRequests: 2,
    estimatedCostUsd: null,
    p95LatencyMs: null,
    asOf: to.toISOString(),
  };
  const point = {
    day: "2026-12-02",
    requests: 2,
    inputTokens: 100,
    outputTokens: 20,
    unknownUsageRequests: 1,
    estimatedCostUsd: null,
  };
  let rows: unknown = [point],
    status = 200;
  const queries: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: string) => {
    const parsed = new URL(url, "http://fixture.invalid");
    queries.push(parsed.search);
    return parsed.pathname.endsWith("timeseries")
      ? Response.json(rows, { status })
      : Response.json(summary);
  });
  const result = await loadAdminUsage(from, to);
  assert.equal(queries[0], queries[1]);
  assert.equal(result.days[0].estimatedCostUsd, null);
  assert.equal(result.summary.estimatedCostUsd, null);
  for (const invalid of [
    [{ ...point, requests: -1 }],
    [{ ...point, day: "2026-02-31" }],
    [point, point],
    [{ ...point, day: "2026-11-30" }],
    {},
    [{ ...point, inputTokens: "100" }],
  ]) {
    rows = invalid;
    await assert.rejects(loadAdminUsage(from, to), /Usage data could not be verified/);
  }
  rows = [];
  assert.deepEqual((await loadAdminUsage(from, to)).days, []);
  status = 503;
  await assert.rejects(
    loadAdminUsage(from, to),
    (error) => error instanceof ApiError && error.status === 503,
  );
});
