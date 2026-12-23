import { api } from "./api";
import type { AttemptSummary } from "./practice";
import { routeHash } from "./routes";

export type LibraryItem = {
  id: string;
  versionId: string;
  type: string;
  title: string;
  track: string;
  minutes: number;
  difficulty?: string;
  objective?: string;
  questions?: unknown[];
  minWords?: number;
  revision?: number;
  approvalPolicy?: string;
  source?: { label: string };
};
export type Filters = { type: string; track: string; q: string; difficulty: string; state: string };
export function latestAttempts(history: AttemptSummary[]) {
  const latest = new Map<string, AttemptSummary>();
  for (const a of history)
    if (a.contentVersionId && !latest.has(a.contentVersionId)) latest.set(a.contentVersionId, a);
  return latest;
}
export async function libraryHistory(writing: boolean, signal: AbortSignal) {
  const history: AttemptSummary[] = [];
  const seen = new Set<string>();
  const params = new URLSearchParams({ limit: "50" });
  if (writing) params.set("writingOnly", "true");
  for (;;) {
    const page = await api<AttemptSummary[]>("/practice/attempts?" + params, { signal });
    if (!Array.isArray(page)) throw new Error("History unavailable");
    history.push(...page);
    if (page.length < 50) return history;
    const cursor = page[page.length - 1].id;
    if (!cursor || seen.has(cursor)) throw new Error("History unavailable");
    seen.add(cursor);
    params.set("cursor", cursor);
  }
}
export function attemptLink(a: AttemptSummary) {
  const route =
    a.contentType === "READING"
      ? "reading-studio"
      : a.contentType === "LISTENING"
        ? "listening-studio"
        : a.state === "SUBMITTED"
          ? "assessment"
          : a.contentType === "WRITING_TASK_1"
            ? "writing-task1"
            : "writing-studio";
  return routeHash(route, { attempt: a.id });
}
export async function libraryPage<T extends LibraryItem>(
  filters: Filters,
  cursor: string,
  latest: Map<string, AttemptSummary>,
  parse: (value: unknown) => T,
  signal: AbortSignal,
) {
  const items: T[] = [];
  const seen = new Set<string>();
  let levels: string[] | undefined;
  const { state, ...input } = filters;
  const params = new URLSearchParams(Object.entries(input).filter(([, value]) => !!value));
  // Content owns eligibility. Only this learner's exact-version history determines progress.
  do {
    if (seen.has(cursor)) throw new Error("Invalid library cursor");
    seen.add(cursor);
    if (cursor) params.set("cursor", cursor);
    params.set("limit", state ? "32" : "8");
    params.set("includeLevels", String(levels === undefined));
    const page = await api<{ items: unknown[]; levels?: string[]; nextCursor: string | null }>(
      "/content/items?" + params,
      { signal },
    );
    levels ??= page.levels ?? [];
    for (const raw of page.items) {
      const item = parse(raw);
      if (item.track !== filters.track || (filters.type && item.type !== filters.type)) continue;
      if (!state || (latest.get(item.versionId)?.state ?? "NEW") === state) items.push(item);
    }
    if (items.length > 8) return { items: items.slice(0, 8), levels, next: items[7].versionId };
    cursor = page.nextCursor ?? "";
  } while (cursor && state);
  return { items, levels, next: cursor };
}
