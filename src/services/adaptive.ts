import { sessionRecovery } from "./recoveryStorage";
import { api } from "./api";
import { startAttempt, type Attempt } from "./practice";
export interface Projection {
  revision: number;
  asOf?: string;
  status: string;
  errorCode?: string | null;
  pendingCorrections?: number;
}
export interface Measurement {
  state: string;
  accuracy: number | null;
  evidenceCount: number;
  comparisonKey: string;
  reasonCode: string;
  totalOpportunities: number;
  correctOpportunities: number;
  lastAssessedAt: string | null;
}
export interface Skill {
  id: string;
  parentId: string | null;
  label: string;
  objective: string;
  state: string;
  accuracy: number | null;
  measurements: Measurement[];
  achievements?: { comparisonKey: string; achievedAt: string; policyVersion: string }[];
}
export interface Mistake {
  id: string;
  skillId: string;
  patternKey: string;
  state: string;
  attemptCount: number;
  independentAttemptCount: number;
  provisionalOccurrences: number;
  freshSuccessCount: number;
  lastSeen: string | null;
  reasonCode: string;
  relapseCount: number;
}
export interface MistakeDetail extends Mistake {
  evidence: {
    evaluationId: string;
    attemptId: string;
    findingId: string;
    finding: { quote: string; explanation: string; start?: number; end?: number } | null;
    submittedAt: string;
    provisional: boolean;
    availability?: string;
  }[];
  transfers: { id: string; sourceAttemptId: string; dueAt: string }[];
}
export interface Task {
  id: string;
  state: "READY" | "ACTIVE" | "COMPLETED" | "SKIPPED";
  attemptId: string | null;
  minutes: number;
  content: {
    id: string;
    versionId: string;
    title: string;
    type: string;
    skillId: string;
    contentHash: string;
    reasonCode: string;
    evidenceIds: string[];
    repeatedMistake?: boolean;
    continuedFromYesterday?: boolean;
    difficulty: string;
  };
}
export interface Plan {
  id?: string;
  duration: number;
  version: number;
  studyDate: string;
  timezone: string;
  availability: string;
  updatedAt: string;
  refreshPending?: boolean;
  mission?: {
    nextTaskId: string | null;
    plannedMinutes: number;
    completedMinutes: number;
    skippedTasks: number;
  };
  tasks: Task[];
  completedTasks: number;
}
export interface StartingSkill {
  kind: "DIAGNOSTIC" | "READING" | "LISTENING";
  skillId: string;
  difficulty: string | null;
  submittedAt: string;
  questions: number;
  answered: number;
  correct: number;
}
export interface Roadmap {
  targetBand: number;
  dailyMinutes: number;
  examDate: string | null;
  dateStatus: "SCHEDULED" | "TODAY" | "EXPIRED" | "NOT_BOOKED";
  strategy: "MAINTAIN" | "BUILD";
  focusSkill: string | null;
  phases: {
    stage: "DIAGNOSTIC" | "PRACTICE" | "CHECK" | "TIMED";
    start: string;
    end: string;
    minutes: number;
  }[];
}
export interface Dashboard {
  nextAction?: import("./nextAction").NextAction;
  relatedPatterns?: { skillId: string; skills: string[]; attemptCount: number }[];
  scheduledWords?: number;
  coverage?: {
    skill: "READING" | "LISTENING" | "SPEAKING" | "WRITING";
    attempts: number;
    independent: number;
    freshIndependent?: number;
    latestMisses?: number;
    lastActivity: string;
  }[];
  studyTime?: { studyDate: string; seconds: number }[];
  activity?: {
    today: string;
    currentDays: number;
    bestDays: number;
    studyDays: number;
    recentDates: string[];
    previousStudyDays?: number;
  };
  roadmap?: Roadmap;
  baseline?: StartingSkill[];
  practiceSamples?: StartingSkill[];
  skills: { items: Skill[]; projection: Projection };
  mistakes: Mistake[];
  projection: Projection;
  completedTaskCount: number;
  trend: {
    studyDate: string;
    submittedAttemptCount: number;
    skillIds?: string[];
    findingAttemptCount: number;
    objectiveMeasuredAttemptCount: number;
  }[];
}
export const studyDate = (value: string) =>
  new Date(value + "T00:00:00Z").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });

// Use the profile calendar date even when the device is in another timezone.
export function studyWeek(activity: Dashboard["activity"], trend: Dashboard["trend"]) {
  if (!activity) {
    const summaries = trend.slice(0, 7);
    return { days: summaries.map((row) => row.studyDate).reverse(), summaries, total: null };
  }
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(activity.today + "T00:00:00Z");
    date.setUTCDate(date.getUTCDate() - 6 + index);
    return date.toISOString().slice(0, 10);
  });
  const summaries = trend.filter(
    (row) => days.includes(row.studyDate) && activity.recentDates.includes(row.studyDate),
  );
  const studied = days.filter((day) => activity.recentDates.includes(day));
  const counts = new Map(summaries.map((row) => [row.studyDate, row.submittedAttemptCount]));
  const complete =
    counts.size === summaries.length &&
    studied.every((day) => {
      const count = counts.get(day);
      return count !== undefined && Number.isSafeInteger(count) && count > 0;
    });
  const sum = summaries.reduce((total, row) => total + row.submittedAttemptCount, 0);
  return { days, summaries, total: complete && Number.isSafeInteger(sum) ? sum : null };
}

export const dashboard = (signal?: AbortSignal, minutes = 15, studyDays: 7 | 30 | 60 = 7) => {
  const params = new URLSearchParams();
  if (minutes !== 15) params.set("minutes", String(minutes));
  if (studyDays !== 7) params.set("studyDays", String(studyDays));
  return api<Dashboard>("/profile/dashboard" + (params.size ? "?" + params : ""), { signal });
};
export const skills = (signal?: AbortSignal) =>
  api<{ items: Skill[]; projection: Projection }>("/profile/skills", { signal });
export const mistakes = (signal?: AbortSignal) =>
  api<{ items: Mistake[]; projection: Projection; trend: Dashboard["trend"] }>(
    "/profile/mistakes",
    { signal },
  );
export const mistake = (id: string, signal?: AbortSignal) =>
  api<MistakeDetail>(`/profile/mistakes/${encodeURIComponent(id)}`, { signal });
export const todayPlan = (minutes: number, signal?: AbortSignal) =>
  api<Plan>(`/profile/plans/today?minutes=${minutes}`, { signal });
export const getPlan = (id: string, signal?: AbortSignal) =>
  api<Plan>(`/profile/plans/${encodeURIComponent(id)}`, { signal });
export const makePlan = (minutes: number, key: string, setupRevision?: number) =>
  api<Plan>("/profile/plans", {
    method: "POST",
    headers: { "Idempotency-Key": key },
    body: JSON.stringify({ minutes, setupRevision }),
  });
export const taskAction = (
  plan: Plan,
  task: Task,
  action: "start" | "skip" | "complete",
  key: string,
  attemptId?: string,
) =>
  api<Plan>(
    `/profile/plans/${encodeURIComponent(plan.id!)}/tasks/${encodeURIComponent(task.id)}/${action}`,
    {
      method: "POST",
      headers: { "Idempotency-Key": key },
      body: JSON.stringify({ expectedVersion: plan.version, ...(attemptId ? { attemptId } : {}) }),
    },
  );
export const adaptiveSelectionKey = (subject: string) =>
  `bandup_adaptive_selection:${encodeURIComponent(subject)}`;
export function rememberAssignment(subject: string, plan: Plan, task: Task) {
  sessionRecovery.setItem(
    adaptiveSelectionKey(subject),
    JSON.stringify({
      planId: plan.id,
      taskId: task.id,
      version: plan.version,
      attemptId: task.attemptId,
      state: task.state,
    }),
  );
}
export const bankAttemptKey = (subject: string) =>
  `bandup_bank_attempt:${encodeURIComponent(subject)}`;
export async function independentAttempt(
  track: string,
  contentId: string,
  contentVersionId: string,
  keys: { session: string; attempt: string },
): Promise<Attempt> {
  const session = await api<{ id: string }>("/practice/sessions", {
    method: "POST",
    headers: { "Idempotency-Key": keys.session },
    body: JSON.stringify({ mode: "INDEPENDENT", track }),
  });
  return startAttempt(keys.attempt, { sessionId: session.id, contentId, contentVersionId });
}
export interface BankQuestion {
  id: string;
  skillId: string;
  patternKey: string;
  prompt: string;
  choices: string[];
}
export interface BankContent {
  difficulty?: string;
  id: string;
  versionId: string;
  revision: number;
  title: string;
  type: "DIAGNOSTIC" | "TRANSFER";
  track: string;
  questions: BankQuestion[];
  writingTask: { id: string; versionId: string } | null;
  objective: string;
  minutes: number;
}
export interface BankOutcome {
  id: string;
  status: string;
  errorCode: string | null;
  projectionStatus: string;
  feedback: {
    status: string;
    groundingStatus: string;
    coverage: {
      questionId: string;
      skillId: string;
      patternKey: string;
      answered: boolean;
      correct: boolean;
    }[];
    findings: { questionId: string; quote: string; explanation: string }[];
  } | null;
}
export const bankOutcome = (attemptId: string, signal?: AbortSignal) =>
  api<BankOutcome>(`/assessments/by-attempt/${encodeURIComponent(attemptId)}`, { signal });
export const saveAnswers = (
  attempt: Attempt,
  answers: Record<string, number>,
  assisted: boolean,
  writing: string,
) =>
  api<Attempt>(`/practice/attempts/${encodeURIComponent(attempt.id)}/answers`, {
    method: "PATCH",
    body: JSON.stringify({ answers, assisted, writing, expectedRevision: attempt.revision }),
  });
export function decodeAnswers(text: string): {
  answers: Record<string, number>;
  assisted: boolean;
  writing: string;
} {
  if (!text) return { answers: {}, assisted: false, writing: "" };
  const data = JSON.parse(text);
  if (
    !data ||
    !data.answers ||
    Array.isArray(data.answers) ||
    typeof data.answers !== "object" ||
    Object.entries(data.answers).some(
      ([key, value]) =>
        !/^[-a-zA-Z0-9_]{1,40}$/.test(key) ||
        !Number.isInteger(value) ||
        Number(value) < 0 ||
        Number(value) > 5,
    ) ||
    typeof data.assisted !== "boolean" ||
    typeof data.writing !== "string"
  )
    throw new Error("The saved answer form is invalid. Reload server state before editing.");
  return data;
}
