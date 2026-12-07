import assert from "node:assert/strict";
import test from "node:test";
import { ROUTES, appLocation, routeHash } from "./routes";
const id = "11111111-2222-4333-8444-555555555555";
test("all 18 routes have an honest availability declaration and known resource deep links", () => {
  assert.equal(Object.keys(ROUTES).length, 18);
  assert.equal(ROUTES["reading-studio"].status, "UNAVAILABLE");
  assert.equal(ROUTES["listening-studio"].status, "UNAVAILABLE");
  const url = routeHash("assessment", {
    attempt: id,
    evaluation: id,
    url: "https://example.invalid",
    owner: "forged",
  });
  assert.equal(url, `#assessment?attempt=${id}&evaluation=${id}`);
  assert.deepEqual(appLocation(url), {
    route: "assessment",
    attemptId: id,
    evaluationId: id,
    contentId: null,
    versionId: null,
    invalidResource: false,
  });
  assert.equal(appLocation("#https://evil.invalid").route, "today");
  assert.equal(appLocation("#writing-studio?attempt=other-user").invalidResource, true);
  assert.equal(appLocation("#writing-task1?attempt=" + id).route, "writing-task1");
});
