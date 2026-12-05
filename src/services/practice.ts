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
