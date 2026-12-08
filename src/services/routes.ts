import type { AppRoute } from "../types/bandup";

export const ROUTES: Record<
  AppRoute,
  { status: "LIVE" | "PARTIAL" | "UNAVAILABLE"; note?: string }
> = {
  today: { status: "LIVE" },
  onboarding: { status: "LIVE" },
  diagnostic: {
    status: "PARTIAL",
    note: "Reviewed objective sub-skills only; no overall IELTS band.",
  },
  "learning-hub": { status: "LIVE" },
  "ai-studio": {
    status: "PARTIAL",
    note: "Saved guided writing/text conversations and recorded Speaking. Roleplay and shadowing remain unavailable.",
  },
  "writing-studio": { status: "LIVE" },
  "writing-task1": { status: "LIVE" },
  "speaking-studio": {
    status: "PARTIAL",
    note: "Private recorded turns, transcript review and grounded language feedback. No pronunciation score or calibrated IELTS band.",
  },
  "reading-studio": {
    status: "UNAVAILABLE",
    note: "Reviewed Reading passages and answer evidence are planned for M10.",
  },
  "listening-studio": {
    status: "UNAVAILABLE",
    note: "Licensed Listening audio and durable answer grading are planned for M10.",
  },
  "mistake-dna": { status: "LIVE" },
  "my-progress": { status: "LIVE" },
  "knowledge-hub": {
    status: "PARTIAL",
    note: "Reviewed knowledge library. Vocabulary scheduling and SRS are planned for M10.",
  },
  "exam-center": {
    status: "PARTIAL",
    note: "Saved writing history is available. Full IELTS mock exams are planned for M10.",
  },
  "learning-session": { status: "LIVE" },
  assessment: { status: "LIVE" },
  settings: { status: "LIVE" },
  admin: {
    status: "PARTIAL",
    note: "Verified AI/content operations. Incident response and production release operations remain M9.",
  },
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function appLocation(hash: string) {
  const [raw, query = ""] = hash.replace(/^#\/?/, "").split("?", 2);
  const route = Object.hasOwn(ROUTES, raw) ? (raw as AppRoute) : "today";
  const params = new URLSearchParams(query.slice(0, 500));
  const resource = (name: string) => {
    const value = params.get(name);
    return value && UUID.test(value) ? value : null;
  };
  return {
    invalidResource:
      ["attempt", "evaluation", "content", "version"].some(
        (name) => params.getAll(name).length > 1 || (params.has(name) && !resource(name)),
      ) ||
      (params.has("evaluation") && !params.has("attempt")) ||
      params.has("content") !== params.has("version"),
    route,
    attemptId: resource("attempt"),
    evaluationId: resource("evaluation"),
    contentId: resource("content"),
    versionId: resource("version"),
  };
}
export function routeHash(route: AppRoute, resources: Record<string, string> = {}) {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(resources))
    if (["attempt", "evaluation", "content", "version"].includes(name) && UUID.test(value))
      params.set(name, value);
  return `#${route}${params.size ? `?${params}` : ""}`;
}
