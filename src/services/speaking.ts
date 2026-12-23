import { api, ApiError } from "./api";
import type { AiJob } from "./ai";
export interface VoiceWord {
  text: string;
  start: number;
  end: number;
  confidence: number;
}
export interface SpeechResult {
  transcript: string;
  words: VoiceWord[];
  confidence: number;
  durationSeconds: number;
  providerMode: "SIMULATED" | "DEEPGRAM";
  uncertain: boolean;
  wordsPerMinute: number;
  notice: string;
  timingNotice: string;
}
export interface SpeechJob {
  id: string;
  state: "QUEUED" | "RUNNING" | "COMPLETED" | "FAILED" | "UNKNOWN";
  result: SpeechResult | null;
  errorCode: string | null;
  version: number;
  attempts: number;
}
export interface VoiceMedia {
  id: string;
  session_id: string;
  state: "CREATED" | "UPLOADED" | "READY" | "DELETING" | "DELETED";
  bytes: number;
  sha256: string;
  duration_seconds: number | null;
  uploadUrl?: string;
  playbackUrl?: string;
}
export interface VoiceSession {
  id: string;
  context_attempt_id: string | null;
  state: "OPEN" | "COMPLETED";
  version: number;
  cue: { title: string; prompt: string; version: string; notice: string };
  turns: {
    mediaId: string;
    rawTranscript: string;
    transcript: string;
    edited: boolean;
    durationSeconds: number;
    confidence: number;
    words: VoiceWord[];
  }[];
  recordings: { id: string; state: VoiceMedia["state"] }[];
  snapshots: { id: string; phase: "FOLLOW_UP" | "FINAL"; version: number }[];
}
export function mediaPath(url: string, id?: string) {
  if (!/^\/api\/v1\/practice\/media\/[a-f0-9-]{36}\/content\?/.test(url))
    throw new Error("The private recording link could not be verified. Refresh the recording.");
  const parsed = new URL(url, "https://private.invalid");
  if (
    (id && parsed.pathname !== `/api/v1/practice/media/${id}/content`) ||
    parsed.hash ||
    !/^\d{1,12}$/.test(parsed.searchParams.get("expires") ?? "") ||
    !/^[a-f0-9]{64}$/.test(parsed.searchParams.get("signature") ?? "") ||
    [...parsed.searchParams.keys()].length !== 2
  )
    throw new Error("The private recording link could not be verified. Refresh the recording.");
  return url.slice("/api/v1".length);
}
function validWords(words: VoiceWord[], duration: number) {
  return (
    Array.isArray(words) &&
    words.length <= 3000 &&
    words.every(
      (w) =>
        w &&
        typeof w.text === "string" &&
        Number.isFinite(w.start) &&
        Number.isFinite(w.end) &&
        w.start >= 0 &&
        w.end >= w.start &&
        w.end <= duration + 0.25 &&
        Number.isFinite(w.confidence) &&
        w.confidence >= 0 &&
        w.confidence <= 1,
    )
  );
}
export function validateVoiceMedia(value: VoiceMedia, id?: string) {
  if (
    !value ||
    (id && value.id !== id) ||
    !/^[a-f0-9-]{36}$/.test(value.id) ||
    !["CREATED", "UPLOADED", "READY", "DELETING", "DELETED"].includes(value.state) ||
    !Number.isSafeInteger(value.bytes) ||
    value.bytes < 44 ||
    value.bytes > 15 * 1024 * 1024 ||
    !/^[a-f0-9]{64}$/.test(value.sha256) ||
    (value.state === "READY" &&
      (!Number.isFinite(value.duration_seconds) ||
        value.duration_seconds! < 1 ||
        value.duration_seconds! > 180))
  )
    throw new Error(
      "The private recording metadata could not be read. Refresh after service recovery.",
    );
  if (value.uploadUrl) mediaPath(value.uploadUrl, value.id);
  if (value.playbackUrl) mediaPath(value.playbackUrl, value.id);
  return value;
}
export async function getVoiceSession(id: string, signal?: AbortSignal) {
  const value = await api<VoiceSession>(
    `/practice/speaking/voice-sessions/${encodeURIComponent(id)}`,
    { signal },
  );
  if (
    !value ||
    value.id !== id ||
    !["OPEN", "COMPLETED"].includes(value.state) ||
    !Number.isSafeInteger(value.version) ||
    !value.cue ||
    typeof value.cue.prompt !== "string" ||
    !Array.isArray(value.turns) ||
    !Array.isArray(value.recordings) ||
    !Array.isArray(value.snapshots) ||
    value.turns.some(
      (t) =>
        !t ||
        typeof t.transcript !== "string" ||
        typeof t.rawTranscript !== "string" ||
        !validWords(t.words, t.durationSeconds),
    )
  )
    throw new Error("The saved voice session could not be read. Refresh after service recovery.");
  return value;
}
export async function listVoiceSessions(signal?: AbortSignal) {
  const rows = await api<{ id: string; state: string; cue: VoiceSession["cue"] }[]>(
    "/practice/speaking/voice-sessions",
    { signal },
  );
  if (
    !Array.isArray(rows) ||
    rows.some(
      (v) =>
        !v ||
        typeof v.id !== "string" ||
        !["OPEN", "COMPLETED"].includes(v.state) ||
        typeof v.cue?.title !== "string",
    )
  )
    throw new Error("The saved voice sessions could not be read. Refresh after service recovery.");
  return rows;
}
export const getVoiceMedia = async (id: string) =>
  validateVoiceMedia(await api<VoiceMedia>(`/practice/media/${encodeURIComponent(id)}`), id);
export function validateSpeechJob(value: SpeechJob, id: string) {
  if (
    !value ||
    value.id !== id ||
    !Number.isSafeInteger(value.version) ||
    !Number.isSafeInteger(value.attempts) ||
    !["QUEUED", "RUNNING", "COMPLETED", "FAILED", "UNKNOWN"].includes(value.state)
  )
    throw new Error("The saved transcription could not be read.");
  if (
    value.state === "COMPLETED" &&
    (!value.result ||
      typeof value.result.transcript !== "string" ||
      !["SIMULATED", "DEEPGRAM"].includes(value.result.providerMode) ||
      (value.result.notice != null && typeof value.result.notice !== "string") ||
      (value.result.timingNotice != null && typeof value.result.timingNotice !== "string") ||
      !validWords(value.result.words, value.result.durationSeconds) ||
      !Number.isFinite(value.result.wordsPerMinute) ||
      value.result.wordsPerMinute < 0 ||
      !Number.isFinite(value.result.confidence) ||
      value.result.confidence < 0 ||
      value.result.confidence > 1 ||
      !Number.isFinite(value.result.durationSeconds) ||
      value.result.durationSeconds <= 0)
  )
    throw new Error("The transcript is incomplete. No speech score was produced.");
  return value;
}
export async function speechJob(id: string, signal?: AbortSignal): Promise<SpeechJob | null> {
  try {
    const value = await api<SpeechJob>(`/ai/speech/jobs/${encodeURIComponent(id)}`, { signal });
    return validateSpeechJob(value, id);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
export async function voiceEvaluation(id: string, signal?: AbortSignal) {
  const value = await api<AiJob>(`/ai/speaking/evaluations/${encodeURIComponent(id)}`, { signal });
  return validateVoiceEvaluation(value);
}
export function validateVoiceEvaluation(value: AiJob) {
  if (
    !value ||
    typeof value.id !== "string" ||
    ![
      "QUEUED",
      "RUNNING",
      "COMPLETED",
      "FAILED",
      "REVIEW_NEEDED",
      "CANCEL_REQUESTED",
      "CANCELLED",
    ].includes(value.state) ||
    (value.state === "COMPLETED" &&
      (!value.result ||
        typeof value.result.reply !== "string" ||
        typeof value.result.summary !== "string" ||
        (value.result.nextAction != null && typeof value.result.nextAction !== "string") ||
        (value.result.uncertainty != null && typeof value.result.uncertainty !== "string") ||
        !Array.isArray(value.result.citations) ||
        !value.result.citations.length ||
        value.result.citations.some(
          (c) =>
            !c ||
            typeof c.quote !== "string" ||
            typeof c.chunkId !== "string" ||
            (c.label != null && typeof c.label !== "string") ||
            (c.attribution != null && typeof c.attribution !== "string"),
        )))
  )
    throw new Error(
      "The saved language review could not be verified. Refresh after service recovery.",
    );
  return value;
}

export async function saveVoiceMedia(
  sessionId: string,
  request: { blob: Blob; id: string; sha: string },
) {
  const { blob } = request;
  let value = await api<VoiceMedia>("/practice/media", {
    method: "POST",
    headers: { "Idempotency-Key": request.id },
    body: JSON.stringify({
      sessionId,
      bytes: blob.size,
      sha256: request.sha,
      consentVersion: "voice-consent-v1",
    }),
  });
  value = validateVoiceMedia(value);
  if (value.state === "CREATED" && value.uploadUrl)
    value = await api<VoiceMedia>(mediaPath(value.uploadUrl), {
      method: "PUT",
      headers: { "Content-Type": "audio/wav" },
      body: blob,
    });
  if (["CREATED", "UPLOADED"].includes(value.state))
    value = await api<VoiceMedia>(`/practice/media/${value.id}/complete`, { method: "POST" });
  value = validateVoiceMedia(value);
  return value;
}
