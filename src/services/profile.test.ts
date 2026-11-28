import assert from "node:assert/strict";
import test from "node:test";
import { displayProfile, preferenceBody, type Preferences } from "./profile";

const saved: Preferences = { name:"Alice", currentLevel:"Not sure yet", examTrack:"Academic", targetBand:7.5,
  officialScore:null, examDate:null, timezone:"Asia/Ho_Chi_Minh", dailyMinutes:15, interests:[], revision:3, onboardingCompletedAt:null };
test("preference adapter preserves revision, nulls and server-owned timezone without inventing scores", () => {
  const profile = displayProfile(saved);
  assert.equal(profile.estimatedBand,"Not assessed");
  assert.equal(profile.examDate,"");
  const body = preferenceBody(profile,saved);
  assert.equal(body.expectedRevision,3);
  assert.equal(body.officialScore,null);
  assert.equal(body.examDate,null);
  assert.equal(body.targetBand,7.5);
  assert.ok(!("ownerId" in body));
  assert.ok(!("estimatedBand" in body));
});
test("invalid score input is rejected before a save request", () => {
  const profile = displayProfile(saved);
  assert.throws(()=>preferenceBody({...profile,officialScore:"NaN"},saved));
  assert.throws(()=>preferenceBody({...profile,targetBand:"Band 7.3"},saved));
  assert.equal(preferenceBody({...profile,targetBand:"Band 8.0+"},saved).targetBand,8);
});
