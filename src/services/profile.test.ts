import assert from "node:assert/strict";
import test from "node:test";
import { displayProfile, preferenceBody, legacyPreferences, type Preferences } from "./profile";

const saved: Preferences = {
  name: "Alice",
  currentLevel: "Not sure yet",
  examTrack: "Academic",
  targetBand: 7.5,
  officialScore: null,
  examDate: null,
  timezone: "Asia/Ho_Chi_Minh",
  dailyMinutes: 15,
  interests: [],
  revision: 3,
  onboardingCompletedAt: null,
  onboardingSkippedAt: null,
  onboardingStatus: "INCOMPLETE",
  daysUntilExam: 0,
  examDateStatus: "NOT_BOOKED",
};
test("preference adapter preserves revision, nulls and server-owned timezone without inventing scores", () => {
  const profile = displayProfile(saved);
  assert.equal(profile.estimatedBand, "Not assessed");
  assert.equal(profile.examDate, "");
  const body = preferenceBody(profile, saved);
  assert.equal(body.expectedRevision, 3);
  assert.equal(body.officialScore, null);
  assert.equal(body.examDate, null);
  assert.equal(body.targetBand, 7.5);
  assert.ok(!("ownerId" in body));
  assert.ok(!("estimatedBand" in body));
});
test("invalid score input is rejected before a save request", () => {
  const profile = displayProfile(saved);
  assert.throws(() => preferenceBody({ ...profile, officialScore: "NaN" }, saved));
  assert.throws(() => preferenceBody({ ...profile, targetBand: "Band 7.3" }, saved));
  assert.equal(preferenceBody({ ...profile, targetBand: "Band 8.0+" }, saved).targetBand, 8);
});

test("exam countdown uses the authoritative server calendar and keeps expired dates", () => {
  assert.equal(
    displayProfile({ ...saved, timezone: "UTC+14:00", daysUntilExam: 3 }).daysUntilExam,
    3,
  );
  assert.equal(
    displayProfile({ ...saved, examDate: "2020-01-01", examDateStatus: "EXPIRED" }).examDate,
    "2020-01-01",
  );
});
test("legacy import only maps editable preferences and rejects invalid versions", () => {
  const input = legacyPreferences(
    JSON.stringify({ name: "Old name", estimatedBand: "9", roles: ["ADMIN"], progress: 100 }),
    saved,
  );
  assert.equal(input.name, "Old name");
  assert.ok(!("roles" in input));
  assert.ok(!("progress" in input));
  assert.ok(!("estimatedBand" in input));
  assert.throws(() => legacyPreferences('{"schemaVersion":2}', saved));
  assert.throws(() => legacyPreferences('{"name":123}', saved));
});
