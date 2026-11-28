import type { LearnerProfile } from "../types/bandup";

export interface Preferences {
  name: string;
  currentLevel: string;
  examTrack: "Academic" | "General Training";
  targetBand: number;
  officialScore: number | null;
  examDate: string | null;
  timezone: string;
  dailyMinutes: number;
  interests: string[];
  revision: number;
  onboardingCompletedAt: string | null;
}

export function displayProfile(p: Preferences): LearnerProfile {
  return {
    name: p.name,
    currentLevel: p.currentLevel,
    examTrack: p.examTrack,
    targetBand: `Band ${p.targetBand.toFixed(1)}`,
    estimatedBand: "Not assessed",
    officialScore: p.officialScore === null ? "None recorded" : p.officialScore.toFixed(1),
    dailyCommitment: `${p.dailyMinutes} min / day`,
    examDate: p.examDate ?? "",
    daysUntilExam: p.examDate ? Math.max(0, Math.ceil((Date.parse(p.examDate)-Date.now())/86400000)) : 0,
    interests: p.interests,
  };
}

export function preferenceBody(p: LearnerProfile, saved: Preferences) {
  const band = (value: string) => {
    const number = Number(value.replace(/^Band\s*/, "").replace(/\+$/, ""));
    if (!Number.isFinite(number) || number < 0 || number > 9 || number*2 !== Math.round(number*2))
      throw new Error("Enter a band from 0 to 9 in half-band steps.");
    return number;
  };
  return {
    name: p.name.trim(), currentLevel: p.currentLevel, examTrack: p.examTrack,
    targetBand: band(p.targetBand), officialScore: ["", "None recorded"].includes(p.officialScore.trim()) ? null : band(p.officialScore),
    examDate: p.examDate || null, timezone: saved.timezone, dailyMinutes: parseInt(p.dailyCommitment,10),
    interests: p.interests, expectedRevision: saved.revision,
  };
}
