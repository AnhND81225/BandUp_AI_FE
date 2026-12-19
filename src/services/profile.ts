import type { LearnerProfile } from "../types/bandup";

export interface Preferences {
  preferredLanguage?: "vi" | "en" | null;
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
  onboardingSkippedAt: string | null;
  onboardingStatus: "INCOMPLETE" | "COMPLETED";
  daysUntilExam: number;
  examDateStatus: "NOT_BOOKED" | "SCHEDULED" | "EXPIRED";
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
    daysUntilExam: p.daysUntilExam,
    interests: p.interests,
  };
}

export function preferenceBody(p: LearnerProfile, saved: Preferences) {
  const band = (value: string) => {
    const number = Number(value.replace(/^Band\s*/, "").replace(/\+$/, ""));
    if (
      !Number.isFinite(number) ||
      number < 0 ||
      number > 9 ||
      number * 2 !== Math.round(number * 2)
    )
      throw new Error("Enter a band from 0 to 9 in half-band steps.");
    return number;
  };
  return {
    name: p.name.trim(),
    currentLevel: p.currentLevel,
    examTrack: p.examTrack,
    targetBand: band(p.targetBand),
    officialScore: ["", "None recorded"].includes(p.officialScore.trim())
      ? null
      : band(p.officialScore),
    examDate: p.examDate || null,
    timezone: saved.timezone,
    dailyMinutes: parseInt(p.dailyCommitment, 10),
    interests: p.interests,
    expectedRevision: saved.revision,
  };
}

// Legacy data is untrusted. Import only editable preferences; never progress, roles or estimated scores.
export function legacyPreferences(raw: string, saved: Preferences) {
  const value = JSON.parse(raw);
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    (value.schemaVersion !== undefined && value.schemaVersion !== 1)
  )
    throw new Error("Unsupported legacy profile version.");
  const fields = [
    "name",
    "currentLevel",
    "examTrack",
    "targetBand",
    "officialScore",
    "dailyCommitment",
    "examDate",
    "interests",
  ] as const;
  const patch: Record<string, unknown> = {};
  for (const field of fields) if (Object.hasOwn(value, field)) patch[field] = value[field];
  for (const [key, val] of Object.entries(patch)) {
    if (
      key === "interests"
        ? !Array.isArray(val) ||
          val.length > 20 ||
          val.some((v) => typeof v !== "string" || v.length > 80)
        : typeof val !== "string"
    )
      throw new Error("Invalid legacy preferences. Your existing data has been kept.");
  }
  return preferenceBody({ ...displayProfile(saved), ...patch }, saved);
}
