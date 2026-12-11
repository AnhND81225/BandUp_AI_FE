import { api } from "./api";
export interface CatalogItem {
  id: string;
  versionId: string;
  revision: number;
  title: string;
  prompt: string;
  type: "WRITING_TASK_1" | "WRITING_TASK_2";
  track: string;
  language: string;
  skillId: string;
  objective: string;
  minutes: number;
  minWords: number;
  contentHash: string;
  source: { id: string; label: string; attribution: string };
  approvalPolicy?: "INDEPENDENT_REVIEW" | "OWNER_APPROVAL";
}
export interface CatalogPage {
  items: CatalogItem[];
  nextCursor: string | null;
}
export const catalog = (
  params: { type?: string; track?: string; skill?: string; cursor?: string },
  signal?: AbortSignal,
) =>
  api<CatalogPage>(
    `/content/items?${new URLSearchParams(Object.entries(params).filter((entry): entry is [string, string] => !!entry[1]))}`,
    { signal },
  );
export const catalogItem = (id: string, versionId: string, signal?: AbortSignal) =>
  api<CatalogItem>(
    `/content/items/${encodeURIComponent(id)}?versionId=${encodeURIComponent(versionId)}`,
    { signal },
  );
