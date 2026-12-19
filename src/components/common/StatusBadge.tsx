import { tr } from "../../i18n";
const labels: Record<string, string> = {
  WRITING_TASK_1: "Writing Task 1",
  WRITING_TASK_2: "Writing Task 2",
  OWNER_CONFIRMED: "Owner-confirmed",
  OWNER_APPROVAL: "Owner-confirmed practice",
  ADMIN_UPLOADED: "Admin uploaded",
  ADMIN_UPLOAD: "Admin upload",
  AI_TUTOR: "AI Tutor",
  REVIEW_NEEDED: "Needs review",
};

/** Display only: API enums and all state-transition checks retain their original values. */
export function displayLabel(value: string | null | undefined): string {
  if (!value?.trim()) return "Unavailable";
  const key = value.trim().replaceAll(" ", "_").toUpperCase();
  if (labels[key]) return labels[key];
  const words = value
    .trim()
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b(ai|rag|api|stt|http|oidc|csrf|json)\b/g, (word) => word.toUpperCase());
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const tones: Record<string, string> = {
  DRAFT: "draft",
  AVAILABLE: "success",
  APPROVED: "success",
  VERIFIED: "success",
  OWNER_CONFIRMED: "success",
  PUBLISHED: "success",
  ACTIVE: "success",
  ENABLED: "success",
  READY: "success",
  COMPLETED: "success",
  SUCCEEDED: "success",
  RESOLVED: "success",
  MASTERED: "success",
  FOUND: "success",
  PENDING: "warning",
  QUEUED: "warning",
  SUBMITTED: "warning",
  IN_REVIEW: "warning",
  PENDING_REVIEW: "warning",
  REVIEW_NEEDED: "warning",
  REVIEW_DUE: "warning",
  NOT_CONFIRMED: "warning",
  OPEN: "warning",
  ACKNOWLEDGED: "warning",
  STALE: "warning",
  RECURRING: "warning",
  NO_CONTEXT: "warning",
  RUNNING: "progress",
  PROCESSING: "progress",
  INDEXING: "progress",
  BUILDING: "progress",
  GENERATING: "progress",
  IN_PROGRESS: "progress",
  LEARNING: "progress",
  DEVELOPING: "progress",
  FAILED: "danger",
  REJECTED: "danger",
  REVOKED: "danger",
  ERROR: "danger",
};

export function StatusBadge({ state, label }: { state?: string | null; label?: string }) {
  const key = state?.trim().replaceAll(" ", "_").toUpperCase() || "";
  return (
    <span className="ui-status" data-state={key} data-tone={tones[key] || "neutral"}>
      {label ?? tr(displayLabel(state))}
    </span>
  );
}
