import type { AppRoute } from "../types/bandup";

export const ROUTES: Record<
  AppRoute,
  { status: "LIVE" | "PARTIAL" | "UNAVAILABLE"; note?: string }
> = {
  today: { status: "LIVE" },
  onboarding: { status: "LIVE" },
  diagnostic: {
    status: "PARTIAL",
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
    note: "Reading practice is not available yet.",
  },
  "listening-studio": {
    status: "UNAVAILABLE",
    note: "Listening practice is not available yet.",
  },
  "mistake-dna": { status: "LIVE" },
  "my-progress": { status: "LIVE" },
  "knowledge-hub": {
    status: "PARTIAL",
    note: "Explore reviewed resources. Scheduled vocabulary reviews are not available yet.",
  },
  "exam-center": {
    status: "PARTIAL",
  },
  "learning-session": { status: "LIVE" },
  assessment: { status: "LIVE" },
  settings: { status: "LIVE" },
  admin: {
    status: "PARTIAL",
    note: "Manage BandUp content, access and AI usage.",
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
