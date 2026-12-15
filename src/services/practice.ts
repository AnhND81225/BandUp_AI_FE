import { localRecovery } from "./recoveryStorage";
import { api } from "./api";
import type { CatalogItem } from "./content";
export interface Attempt {
  id: string;
  sessionId: string;
  state: "DRAFT" | "SUBMITTED";
  revision: number;
  text: string;
  contentId: string;
  contentVersionId: string;
  contentVersion: number;
  content: CatalogItem;
  mode: "GUIDED" | "INDEPENDENT";
  startedAt: string;
  submittedAt: string | null;
  assessmentStatus: "NOT_SUBMITTED" | "PENDING_ASSESSMENT";
  publicationStatus: "PENDING" | "DELIVERED" | "FAILED" | null;
  previousAttemptId: string | null;
}
export interface AttemptSummary {
  id: string;
  state: Attempt["state"];
  revision: number;
  startedAt: string;
  submittedAt: string | null;
  title: string;
  contentId: string;
  contentVersionId: string;
  contentType:
    "WRITING_TASK_1" | "WRITING_TASK_2" | "DIAGNOSTIC" | "TRANSFER" | "READING" | "LISTENING";
  mode: "GUIDED" | "INDEPENDENT";
  track: string;
}
export const getAttempt = (id: string, signal?: AbortSignal) =>
  api<Attempt>(`/practice/attempts/${encodeURIComponent(id)}`, { signal });
export const listAttempts = (version: string, signal?: AbortSignal) =>
  api<AttemptSummary[]>(`/practice/attempts?contentVersionId=${encodeURIComponent(version)}`, {
    signal,
  });
export const startSession = (key: string, track: string, signal?: AbortSignal) =>
  api<{ id: string }>("/practice/sessions", {
    method: "POST",
    signal,
    headers: { "Idempotency-Key": key },
    body: JSON.stringify({ mode: "GUIDED", track }),
  });
export const startAttempt = (
  key: string,
  body: {
    sessionId: string;
    contentId: string;
    contentVersionId: string;
    previousAttemptId?: string;
  },
  signal?: AbortSignal,
) =>
  api<Attempt>("/practice/attempts", {
    method: "POST",
    signal,
    headers: { "Idempotency-Key": key },
    body: JSON.stringify(body),
  });
export const saveDraft = (id: string, text: string, expectedRevision: number) =>
  api<Attempt>(`/practice/attempts/${encodeURIComponent(id)}/draft`, {
    method: "PATCH",
    body: JSON.stringify({ text, expectedRevision }),
  });
export const submitAttempt = (id: string, key: string, expectedRevision: number) =>
  api<{
    id: string;
    state: "SUBMITTED";
    revision: number;
    eventId: string;
    assessmentStatus: "PENDING_ASSESSMENT";
  }>(`/practice/attempts/${encodeURIComponent(id)}/submit`, {
    method: "POST",
    headers: { "Idempotency-Key": key },
    body: JSON.stringify({ expectedRevision }),
  });

export const recentWriting = (signal?: AbortSignal) =>
  api<AttemptSummary[]>("/practice/attempts?writingOnly=true&limit=10", { signal });

const validKey = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
export function startKeys(storageKey: string) {
  let value: { session: string; attempt: string } | null = null;
  try {
    value = JSON.parse(localRecovery.getItem(storageKey) || "null");
  } catch {}
  if (!value || !validKey(value.session) || !validKey(value.attempt))
    value = { session: crypto.randomUUID(), attempt: crypto.randomUUID() };
  localRecovery.setItem(storageKey, JSON.stringify(value));
  return value;
}
export function submissionIntent(storageKey: string, revision: number) {
  let value: { key: string; revision: number } | null = null;
  try {
    value = JSON.parse(localRecovery.getItem(storageKey) || "null");
  } catch {}
  if (!value || !validKey(value.key) || value.revision !== revision)
    value = { key: crypto.randomUUID(), revision };
  localRecovery.setItem(storageKey, JSON.stringify(value));
  return value;
}

export const recentAttempts = (signal: AbortSignal) =>
  api<AttemptSummary[]>("/practice/attempts?limit=50", { signal });
