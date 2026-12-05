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
