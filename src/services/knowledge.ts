import { api } from "./api";

export interface KnowledgeCard {
  id: string;
  versionId: string;
  title: string;
  objective: string;
  skillId: string;
  track: string;
  language: string;
  sourceLabel: string;
  attribution: string;
}
export interface KnowledgeDetail extends KnowledgeCard {
  sourceId: string;
  sourceUrl: string | null;
  chunks: Array<{ id: string; section: string; text: string }>;
}
export interface KnowledgePage {
  items: KnowledgeCard[];
  nextCursor: string | null;
}
export const knowledgePage = (
  filters: { track: string; skill?: string; query?: string; cursor?: string },
  signal?: AbortSignal,
) =>
  api<KnowledgePage>(
    `/content/knowledge?${new URLSearchParams(Object.entries(filters).filter((entry): entry is [string, string] => !!entry[1]))}`,
    { signal },
  );
export const knowledgeDetail = (id: string, signal?: AbortSignal) =>
  api<KnowledgeDetail>(`/content/knowledge/${encodeURIComponent(id)}`, { signal });
export interface KnowledgeMetadata {
  sourceId: string;
  title: string;
  objective: string;
  skillId: string;
  track: string;
  language: string;
  reviewerId: string;
}
export async function importKnowledge(metadata: KnowledgeMetadata, file: File) {
  const payload = await knowledgeFile(file);
  return knowledgeCommand("/knowledge/imports", { metadata, ...payload });
}

async function knowledgeFile(file: File) {
  if (file.size < 1 || file.size > 5 * 1024 * 1024)
    throw new Error("Select a file between 1 byte and 5MB.");
  const format = file.name.split(".").pop()?.toLowerCase();
  if (!format || !["txt", "md", "pdf"].includes(format))
    throw new Error("Use UTF-8 TXT, Markdown or a text PDF.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192)
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return { format, base64: btoa(binary) };
}

export interface KnowledgeUpload {
  id: string;
  fileName: string;
  sourceId: string;
  sourceVersion: number;
  versionId: string;
  jobId: string;
  jobVersion: number;
  indexId: string;
  state: "PROCESSING" | "AVAILABLE" | "FAILED" | "REMOVED";
  jobState: string;
  errorCode: string | null;
  chunkCount: number;
  indexedChunks: number;
  createdAt: string;
  publicationPolicy: "ADMIN_UPLOAD";
}

export async function uploadKnowledge(file: File) {
  const payload = await knowledgeFile(file);
  return knowledgeCommand<KnowledgeUpload>("/knowledge/uploads", {
    fileName: file.name,
    ...payload,
  }).then(checkedUpload);
}

function checkedUpload(row: KnowledgeUpload): KnowledgeUpload {
  if (
    !row ||
    !["PROCESSING", "AVAILABLE", "FAILED", "REMOVED"].includes(row.state) ||
    row.publicationPolicy !== "ADMIN_UPLOAD" ||
    typeof row.fileName !== "string" ||
    ![row.id, row.sourceId, row.versionId, row.jobId, row.indexId].every(
      (id) => typeof id === "string" && /^[a-f0-9-]{36}$/i.test(id),
    ) ||
    ![row.sourceVersion, row.jobVersion, row.chunkCount, row.indexedChunks].every(
      (n) => Number.isSafeInteger(n) && n >= 0,
    ) ||
    row.indexedChunks > row.chunkCount ||
    (row.state === "AVAILABLE" &&
      (row.chunkCount === 0 ||
        row.indexedChunks !== row.chunkCount ||
        row.jobState !== "COMPLETED"))
  )
    throw new Error("Document status could not be verified. Refresh before another action.");
  return row;
}

export async function knowledgeUploads(signal?: AbortSignal) {
  const rows = await api<KnowledgeUpload[]>("/admin/content/knowledge/uploads", { signal });
  if (!Array.isArray(rows)) throw new Error("Document status could not be verified.");
  return rows.map(checkedUpload);
}
export function knowledgeCommand<T>(path: string, body: unknown) {
  return api<T>(`/admin/content${path}`, {
    method: "POST",
    headers: { "Idempotency-Key": crypto.randomUUID() },
    body: JSON.stringify(body),
  });
}
export interface RagIndex {
  id: string;
  version_id: string;
  documentId: string;
  title: string;
  model: string;
  dimension: number;
  revision: number;
  state: string;
  version: number;
  documentVersion: number;
  chunkCount: number;
  embeddedCount: number;
}
export interface RagStatus {
  control: { active_policy: string; version: number };
  model: string;
  dimension: number;
  indexes: RagIndex[];
  retrieval: { requests: number; noContext: number; p95Ms: number | null };
  reviewedCases: number;
  productionQualityGate: string;
  recentTraces: Array<{
    id: string;
    purpose: string;
    policy: string;
    status: string;
    duration_ms: number;
    hits: Array<{ chunkId: string; documentVersionId: string; indexRevisionId: string }>;
  }>;
}
export interface RagCase {
  id: string;
  query_text: string;
  category: string;
  skill_id: string;
  track: string;
  state: string;
  version: number;
  reviewer_id: string;
  corpus_hash: string;
  gold_chunks: string[];
}
export interface RagReport {
  id: string;
  state: string;
  version: number;
  reviewer_id: string;
  provider_mode: string | null;
  error_code: string | null;
  target_index: string | null;
  corpus_hash: string;
  model: string;
  metrics: Record<string, unknown> | null;
  outcomes: Array<{ caseId: string; baselineChunkIds: string[]; hybridChunkIds: string[] }>;
}
export interface RagGate {
  id: string;
  state: string;
  version: number;
  reviewer_id: string;
  approval_ref: string;
  policy: Record<string, unknown>;
}
export interface GenerationJob {
  diagnostic?: boolean;
  id: string;
  state: string;
  version: number;
  error_code: string | null;
  version_id: string | null;
  provenance: Record<string, unknown> | null;
}
export async function previewRetrieval(input: {
  synthetic: boolean;
  queryText: string;
  skillId: string;
  track: string;
  language: string;
  policy: string;
  targetIndex: string | null;
}): Promise<RagPreview> {
  const data = await knowledgeCommand<RagPreview>("/rag/preview", input);
  const text = (value: unknown) => typeof value === "string" && value.trim().length > 0;
  if (
    !data ||
    !Array.isArray(data.hits) ||
    data.status !== (data.hits.length ? "FOUND" : "NO_CONTEXT") ||
    data.policy !== input.policy ||
    !text(data.providerMode) ||
    !text(data.callId) ||
    !Number.isSafeInteger(data.retrievalMs) ||
    data.retrievalMs < 0 ||
    data.hits.some(
      (hit) =>
        !hit ||
        ![hit.chunkId, hit.documentVersionId, hit.text, hit.label].every(text) ||
        typeof hit.section !== "string" ||
        typeof hit.attribution !== "string",
    )
  )
    throw new Error("Retrieval result could not be verified.");
  return data;
}

export interface RagPreview {
  status: string;
  policy: string;
  providerMode: string;
  retrievalMs: number;
  callId: string;
  accounting: Record<string, unknown>;
  hits: Array<{
    chunkId: string;
    documentVersionId: string;
    label: string;
    section: string;
    text: string;
    attribution: string;
  }>;
}
