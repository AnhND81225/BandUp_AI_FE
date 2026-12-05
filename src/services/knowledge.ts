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
  if (file.size < 1 || file.size > 5 * 1024 * 1024)
    throw new Error("Select a file between 1 byte and 5MB.");
  const format = file.name.split(".").pop()?.toLowerCase();
  if (!format || !["txt", "md", "pdf"].includes(format))
    throw new Error("Use UTF-8 TXT, Markdown or a text PDF.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192)
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return knowledgeCommand("/knowledge/imports", { metadata, format, base64: btoa(binary) });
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
  id: string;
  state: string;
  version: number;
  error_code: string | null;
  version_id: string | null;
  provenance: Record<string, unknown> | null;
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
