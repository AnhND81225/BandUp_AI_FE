import { api } from "./api";
export interface Finding {
  id: string;
  criterion: string;
  skillId: string;
  start: number;
  end: number;
  quote: string;
  explanation: string;
  hint1: string;
  hint2: string;
  suggestion?: string;
  category: string;
  confidence: number;
}
export interface Feedback {
  summary: string;
  reply: string;
  passed: boolean;
  nextAction: string;
  uncertainty: string;
  scoreEstimate: number | null;
  scoreStatus: string;
  groundingStatus: string;
  providerMode: "SIMULATED" | "OPENAI";
  criteria: { criterion: string; score: number | null; why: string; how: string }[];
  findings: Finding[];
  citations: {
    chunkId: string;
    documentVersionId: string;
    quote: string;
    label: string;
    url: string | null;
    attribution: string;
  }[];
}
export interface Assessment {
  projectionStatus?: string;
  id: string;
  attemptId: string;
  submittedRevision: number;
  revision: number;
  status: "QUEUED" | "RUNNING" | "COMPLETED" | "FAILED" | "REVIEW_NEEDED" | "CANCELLED";
  feedback: Feedback | null;
  errorCode: string | null;
  rubricVersion: string;
  scorerVersion: string;
  jobId: string;
  jobVersion: number;
  isOfficial: false;
  createdAt: string;
  feedbackAvailability?: "AVAILABLE" | "SOURCE_REVIEW_REQUIRED" | "TEMPORARILY_UNAVAILABLE";
  sourceErrorCode?: string;
}
export const byAttempt = (id: string, signal?: AbortSignal) =>
  api<Assessment>(`/assessments/by-attempt/${encodeURIComponent(id)}`, { signal });
export const getAssessment = (id: string, signal?: AbortSignal) =>
  api<Assessment>(`/assessments/${encodeURIComponent(id)}`, { signal });
export const assessmentHistory = (signal?: AbortSignal) =>
  api<Assessment[]>("/assessments", { signal });
export const retryAssessment = (value: Assessment, key: string, reason: string) =>
  api<{ id: string; jobId: string; status: string }>(
    `/assessments/${encodeURIComponent(value.id)}/retry`,
    {
      method: "POST",
      headers: { "Idempotency-Key": key },
      body: JSON.stringify({ expectedVersion: value.jobVersion, reason }),
    },
  );
export function evidenceSegments(text: string, findings: Finding[]) {
  const valid = findings
    .filter(
      (f) =>
        Number.isInteger(f.start) &&
        Number.isInteger(f.end) &&
        f.start >= 0 &&
        f.end > f.start &&
        f.end <= text.length &&
        text.slice(f.start, f.end) === f.quote,
    )
    .sort((a, b) => a.start - b.start);
  const parts: { text: string; findingId?: string }[] = [];
  let offset = 0;
  for (const finding of valid) {
    if (finding.start < offset) continue;
    if (finding.start > offset) parts.push({ text: text.slice(offset, finding.start) });
    parts.push({ text: finding.quote, findingId: finding.id });
    offset = finding.end;
  }
  parts.push({ text: text.slice(offset) });
  return parts;
}

// Only unambiguous replacements may be previewed against the submitted UTF-16 offsets.
export function previewableFindings(text: string, findings: Finding[]) {
  return findings.filter(
    (f) =>
      typeof f.suggestion === "string" &&
      f.suggestion.trim() &&
      f.suggestion.length <= 2000 &&
      !/[\p{Cc}\p{Cs}]/u.test(f.suggestion) &&
      f.suggestion !== f.quote &&
      Number.isInteger(f.start) &&
      Number.isInteger(f.end) &&
      f.start >= 0 &&
      f.start < f.end &&
      f.end <= text.length &&
      text.slice(f.start, f.end) === f.quote &&
      !findings.some(
        (other) =>
          other !== f && (other.id === f.id || (other.start < f.end && other.end > f.start)),
      ),
  );
}
