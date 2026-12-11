import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { ApiError } from "./api";
import {
  importOwnerPractice,
  parsePracticePack,
  publishOwnerPractice,
  readOwnerDraft,
} from "./ownerPractice";

const item = "00000000-0000-0000-0000-000000000001";
const version = "00000000-0000-0000-0000-000000000002";
const source = "00000000-0000-0000-0000-000000000003";
const starter = JSON.parse(readFileSync("public/practice/writing-starter-v1.json", "utf8"));

test("Starter pack imports ten bounded prompts without granting review or calibration", () => {
  const pack = parsePracticePack(starter);
  assert.equal(pack.tasks.length, 10);
  assert.equal(pack.tasks.filter((task) => task.type === "WRITING_TASK_1").length, 2);
  assert.equal(pack.tasks.filter((task) => task.type === "WRITING_TASK_2").length, 8);
  assert.ok(!JSON.stringify(pack).includes("reviewerId"));
  assert.ok(!JSON.stringify(pack).includes('"approved":true'));
  assert.throws(() =>
    parsePracticePack({ ...starter, prompts: Array(21).fill(starter.prompts[0]) }),
  );
  assert.throws(() =>
    parsePracticePack({ ...starter, source: { ...starter.source, uri: "file:///private" } }),
  );
});

test("Owner publication uses the inspected version, CSRF, confirmation and strict receipts", async (t) => {
  let corrupt = false;
  const mutations: unknown[] = [];
  const row = {
    id: version,
    item_id: item,
    title: "Fixture practice",
    type: "WRITING_TASK_2",
    state: "DRAFT",
    version: 0,
    approval_policy: "OWNER_APPROVAL",
    body: { prompt: "Synthetic practice prompt", minutes: 40, minWords: 250 },
  };
  t.mock.method(globalThis, "fetch", async (url: string, init?: RequestInit) => {
    if (url === "/api/v1/auth/csrf")
      return Response.json({ headerName: "X-XSRF-TOKEN", token: "fixture-csrf" });
    if (init?.method !== "POST") return Response.json(row);
    assert.equal(new Headers(init.headers).get("X-XSRF-TOKEN"), "fixture-csrf");
    assert.match(new Headers(init.headers).get("Idempotency-Key")!, /^[a-f0-9-]{36}$/);
    mutations.push(JSON.parse(String(init.body)));
    if (url.endsWith("/imports"))
      return Response.json({
        sourceId: source,
        approvalPolicy: "OWNER_APPROVAL",
        drafts: parsePracticePack(starter).tasks.map((task) => ({
          id: item,
          versionId: version,
          title: task.title,
          state: "DRAFT",
          version: 0,
        })),
      });
    return Response.json({
      id: item,
      versionId: version,
      state: "PUBLISHED",
      version: corrupt ? 7 : 1,
      approvalPolicy: "OWNER_APPROVAL",
    });
  });
  await importOwnerPractice(parsePracticePack(starter));
  const draft = await readOwnerDraft(item, version);
  await publishOwnerPractice(draft, "Synthetic owner review only");
  assert.deepEqual(mutations[1], {
    expectedVersion: 0,
    contentReviewed: true,
    permittedDisplay: true,
    reason: "Synthetic owner review only",
  });
  corrupt = true;
  await assert.rejects(
    publishOwnerPractice(draft, "Synthetic malformed receipt"),
    /could not be verified/,
  );
});

test("Denied practice publication remains denied and is never retried automatically", async (t) => {
  let writes = 0;
  t.mock.method(globalThis, "fetch", async (url: string) => {
    if (url === "/api/v1/auth/csrf")
      return Response.json({ headerName: "X-XSRF-TOKEN", token: "fixture-csrf" });
    writes++;
    return Response.json({ detail: "Owner permission required" }, { status: 403 });
  });
  await assert.rejects(
    importOwnerPractice(parsePracticePack(starter)),
    (error) => error instanceof ApiError && error.status === 403,
  );
  assert.equal(writes, 1);
});
