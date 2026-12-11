import { api } from "./api";

export interface PracticeTask {
  title: string;
  objective: string;
  type: "WRITING_TASK_1" | "WRITING_TASK_2";
  skillId: "writing.task1" | "writing.task2";
  track: "Academic" | "General Training";
  language: string;
  prompt: string;
  minutes: number;
  minWords: number;
}
export interface PracticeImport {
  title: string;
  sourceUri: string;
  attribution: string;
  tasks: PracticeTask[];
}
export interface OwnerDraft {
  id: string;
  item_id: string;
  title: string;
  type: string;
  state: "DRAFT" | "PUBLISHED" | "RETIRED";
  version: number;
  approval_policy: "OWNER_APPROVAL";
  body: { prompt: string; minutes: number; minWords: number };
}

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("Choose a valid Writing practice JSON file.");
  return value as Record<string, unknown>;
}
function text(value: unknown, max: number): string {
  if (typeof value !== "string" || !value.trim() || value.length > max)
    throw new Error("A required practice field is missing or exceeds its size limit.");
  return value;
}
const uuid = (value: unknown): value is string =>
  typeof value === "string" && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);

/** Reuses the repository seed format; imports prompts only, without review or knowledge claims. */
export function parsePracticePack(value: unknown): PracticeImport {
  const pack = object(value),
    source = object(pack.source);
  if (
    pack.schemaVersion !== 1 ||
    !Array.isArray(pack.prompts) ||
    pack.prompts.length < 1 ||
    pack.prompts.length > 20
  )
    throw new Error("Use a version 1 practice pack containing 1–20 Writing prompts.");
  const tasks = pack.prompts.map((entry): PracticeTask => {
    const draft = object(object(entry).draft);
    const task1 = draft.type === "WRITING_TASK_1";
    if (
      (!task1 && draft.type !== "WRITING_TASK_2") ||
      draft.skillId !== (task1 ? "writing.task1" : "writing.task2") ||
      !["Academic", "General Training"].includes(String(draft.track)) ||
      draft.minutes !== (task1 ? 20 : 40) ||
      draft.minWords !== (task1 ? 150 : 250)
    )
      throw new Error("Check each task type, skill, track, time and minimum word count.");
    return {
      title: text(draft.title, 200),
      objective: text(draft.objective, 1000),
      type: task1 ? "WRITING_TASK_1" : "WRITING_TASK_2",
      skillId: task1 ? "writing.task1" : "writing.task2",
      track: draft.track as PracticeTask["track"],
      language: text(draft.language, 20),
      prompt: text(draft.prompt, 16000),
      minutes: draft.minutes as number,
      minWords: draft.minWords as number,
    };
  });
  const sourceUri = text(source.uri, 1000);
  if (!/^(https:\/\/\S+|urn:\S+)$/.test(sourceUri))
    throw new Error("Practice provenance must be an HTTPS link or original-content URN.");
  return {
    title: text(source.title, 200),
    sourceUri,
    attribution: text(source.attribution, 1000),
    tasks,
  };
}

export async function importOwnerPractice(pack: PracticeImport) {
  const result = object(
    await api<unknown>("/admin/content/practice/imports", {
      method: "POST",
      headers: { "Idempotency-Key": crypto.randomUUID() },
      body: JSON.stringify(pack),
    }),
  );
  if (
    result.approvalPolicy !== "OWNER_APPROVAL" ||
    !uuid(result.sourceId) ||
    !Array.isArray(result.drafts) ||
    result.drafts.length !== pack.tasks.length ||
    !result.drafts.every((entry) => {
      const draft = object(entry);
      return (
        uuid(draft.id) &&
        uuid(draft.versionId) &&
        typeof draft.title === "string" &&
        ["DRAFT", "PUBLISHED", "RETIRED"].includes(String(draft.state)) &&
        Number.isSafeInteger(draft.version)
      );
    })
  )
    throw new Error(
      "Import result could not be verified. Refresh the saved drafts before retrying.",
    );
  return result;
}

export async function readOwnerDraft(item: string, version: string): Promise<OwnerDraft> {
  const result = object(
    await api<unknown>(
      `/admin/content/items/${encodeURIComponent(item)}/versions/${encodeURIComponent(version)}`,
    ),
  );
  const body = object(result.body);
  if (
    result.id !== version ||
    result.item_id !== item ||
    result.approval_policy !== "OWNER_APPROVAL" ||
    !["DRAFT", "PUBLISHED", "RETIRED"].includes(String(result.state)) ||
    !Number.isSafeInteger(result.version) ||
    Number(result.version) < 0 ||
    typeof result.title !== "string" ||
    !["WRITING_TASK_1", "WRITING_TASK_2"].includes(String(result.type)) ||
    typeof body.prompt !== "string" ||
    !Number.isSafeInteger(body.minutes) ||
    !Number.isSafeInteger(body.minWords)
  )
    throw new Error("Practice preview could not be verified. Refresh before publishing.");
  return result as unknown as OwnerDraft;
}

export async function publishOwnerPractice(draft: OwnerDraft, reason: string) {
  const result = object(
    await api<unknown>(
      `/admin/content/practice/items/${encodeURIComponent(draft.item_id)}/versions/${encodeURIComponent(draft.id)}/publish`,
      {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({
          expectedVersion: draft.version,
          contentReviewed: true,
          permittedDisplay: true,
          reason,
        }),
      },
    ),
  );
  if (
    result.id !== draft.item_id ||
    result.versionId !== draft.id ||
    result.state !== "PUBLISHED" ||
    result.approvalPolicy !== "OWNER_APPROVAL" ||
    result.version !== draft.version + 1
  )
    throw new Error("Publication could not be verified. Refresh saved state before retrying.");
}
