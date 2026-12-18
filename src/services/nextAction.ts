import type { Dashboard, Plan, Task } from "./adaptive";

export type NextAction =
  | { kind: "START"; reasonCode: string; planId: string; planVersion: number; taskId: string }
  | {
      kind: "RESUME";
      reasonCode: "ACTIVE_TASK";
      planId: string;
      planVersion: number;
      taskId: string;
      attemptId: string;
    }
  | { kind: "PLAN"; reasonCode: "PLAN_REQUIRED" }
  | { kind: "DIAGNOSTIC"; reasonCode: "BASELINE_REQUIRED" }
  | { kind: "REVIEW_WORDS"; reasonCode: "WORDS_DUE"; dueCount: number }
  | { kind: "GRAMMAR"; reasonCode: "SUPPORTED_SKILL_GAP"; skillId: string }
  | { kind: "STUDIO"; reasonCode: "COVERAGE_PRACTICE"; skillId: string };

export function recommendation(data: Dashboard, plan: Plan, task?: Task) {
  const a = data.nextAction;
  const stale =
    plan.refreshPending ||
    !["CURRENT_AS_OF", "NO_EVIDENCE", "CURRENT"].includes(data.projection.status);
  if (!a && !data.relatedPatterns && (!stale || task?.state === "ACTIVE")) return "legacy";
  if (!a || (stale && a.kind !== "RESUME")) return "refresh";
  if (a.kind === "RESUME" || a.kind === "START") {
    if (
      !task ||
      !plan.id ||
      plan.id !== a.planId ||
      a.taskId !== task.id ||
      plan.version !== a.planVersion
    )
      return "refresh";
    if (a.kind === "RESUME")
      return task.state === "ACTIVE" &&
        a.reasonCode === "ACTIVE_TASK" &&
        a.attemptId &&
        a.attemptId === task.attemptId
        ? "assigned"
        : "refresh";
    return task.state === "READY" && a.reasonCode === task.content.reasonCode
      ? "assigned"
      : "refresh";
  }
  if (task) return "refresh";
  switch (a.kind) {
    case "PLAN":
      if (a.reasonCode === "PLAN_REQUIRED")
        return {
          title: "Plan your next session",
          body: "Choose how much time you have today.",
          label: "Choose time",
          href: null,
        };
      break;
    case "DIAGNOSTIC":
      if (a.reasonCode === "BASELINE_REQUIRED")
        return {
          title: "Find your starting point",
          body: "A short independent check helps choose your first lessons.",
          label: "Open diagnostic",
          href: "#diagnostic",
        };
      break;
    case "REVIEW_WORDS":
      if (a.reasonCode === "WORDS_DUE" && Number.isSafeInteger(a.dueCount) && a.dueCount > 0)
        return {
          title: a.dueCount + (a.dueCount === 1 ? " word is due" : " words are due"),
          body: "Recall the meaning before you reveal each card.",
          label: "Review vocabulary",
          href: "#knowledge-hub?study=due",
        };
      break;
    case "GRAMMAR": {
      const group = data.relatedPatterns?.find((g) => g.skillId === a.skillId);
      if (
        a.reasonCode === "SUPPORTED_SKILL_GAP" &&
        group &&
        ["grammar.tense", "grammar.agreement", "grammar.articles"].includes(a.skillId)
      )
        return {
          title: "Practise " + a.skillId.split(".")[1],
          body:
            "This pattern appeared in " +
            group.attemptCount +
            " independent attempts. Try a guided exercise.",
          label: "Open grammar",
          href: "#knowledge-hub?grammar=" + a.skillId,
        };
      break;
    }
    case "STUDIO":
      if (
        a.reasonCode === "COVERAGE_PRACTICE" &&
        ["reading", "listening", "speaking", "writing"].includes(a.skillId)
      )
        return {
          title: "Try " + a.skillId,
          body: "You have no saved assessments for this skill yet.",
          label: "Open studio",
          href: "#" + a.skillId + "-studio",
        };
      break;
  }
  return "refresh";
}
