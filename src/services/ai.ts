import type { CoachEvidence } from "../types/bandup";
import { recoveryGet, recoverySet } from "./recoveryStorage";
import { api } from "./api";
import type { Feedback } from "./assessment";
export interface AiJob {
  id: string;
  state:
    | "QUEUED"
    | "RUNNING"
    | "COMPLETED"
    | "FAILED"
    | "REVIEW_NEEDED"
    | "CANCEL_REQUESTED"
    | "CANCELLED";
  errorCode: string | null;
  result: Feedback | null;
  version: number;
}
// Coach renders reverified messages from the thread, never the raw model result.
export type CoachJob = Omit<AiJob, "result"> & {
  result?: (CoachEvidence & { reply: string }) | null;
};
export interface Thread {
  id: string;
  attempt_id: string;
  kind: "COACH" | "SPEAKING_TEXT";
  messages: (CoachEvidence & {
    id: string;
    role: "USER" | "ASSISTANT";
    text: string;
    jobId: string;
  })[];
  jobs: AiJob[];
}
export const listThreads = (attemptId: string, signal?: AbortSignal) =>
  api<{ id: string; kind: Thread["kind"] }[]>(
    `/ai/coach/threads?attemptId=${encodeURIComponent(attemptId)}`,
    { signal },
  );
export const getThread = (id: string, signal?: AbortSignal) =>
  api<Thread>(`/ai/coach/threads/${encodeURIComponent(id)}`, { signal });
export const createThread = (
  attemptId: string,
  kind: Thread["kind"],
  key: string,
  signal?: AbortSignal,
) =>
  api<{ id: string }>("/ai/coach/threads", {
    method: "POST",
    signal,
    headers: { "Idempotency-Key": key },
    body: JSON.stringify({ attemptId, kind }),
  });
export const sendMessage = (id: string, text: string, key: string, signal?: AbortSignal) =>
  api<CoachJob>(`/ai/coach/threads/${encodeURIComponent(id)}/messages`, {
    method: "POST",
    signal,
    headers: { "Idempotency-Key": key },
    body: JSON.stringify({ text }),
  });
export const getAiJob = (id: string, signal?: AbortSignal) =>
  api<CoachJob>(`/ai/jobs/${encodeURIComponent(id)}`, { signal });
export const lastAttemptKey = (subject: string) =>
  `bandup_last_attempt:${encodeURIComponent(subject)}`;
export function commandKey(storageKey: string, body: string) {
  const raw = recoveryGet(storageKey);
  let saved: { body: string; key: string } | null = null;
  try {
    saved = raw ? JSON.parse(raw) : null;
  } catch {}
  if (!saved || saved.body !== body) {
    saved = { body, key: crypto.randomUUID() };
    recoverySet(storageKey, JSON.stringify(saved));
  }
  return saved.key;
}
export async function ownCoach(subject: string, attemptId: string, signal?: AbortSignal) {
  const existing = (await listThreads(attemptId, signal)).find((t) => t.kind === "COACH");
  if (existing) return existing.id;
  return (
    await createThread(
      attemptId,
      "COACH",
      commandKey(`bandup_coach_start:${encodeURIComponent(subject)}:${attemptId}`, attemptId),
      signal,
    )
  ).id;
}
export async function waitForJob(id: string, signal: AbortSignal) {
  for (let n = 0; n < 30; n++) {
    signal.throwIfAborted();
    const job = await getAiJob(id, signal);
    if (!["QUEUED", "RUNNING", "CANCEL_REQUESTED"].includes(job.state)) return job;
    await new Promise<void>((resolve, reject) => {
      const abort = () => {
        clearTimeout(timer);
        reject(signal.reason);
      };
      const timer = setTimeout(
        () => {
          signal.removeEventListener("abort", abort);
          resolve();
        },
        Math.min(8000, 1000 * 2 ** Math.min(n, 3)),
      );
      signal.addEventListener("abort", abort, { once: true });
    });
  }
  throw new Error(
    "The saved AI job is still processing. Check its status later; do not send a duplicate request.",
  );
}
