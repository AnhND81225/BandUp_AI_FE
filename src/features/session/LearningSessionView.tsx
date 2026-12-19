import { missionReasons } from "./missionReasons";
import { tr } from "../../i18n";
import { ApiError } from "../../services/api";
import { ActionPillButton } from "../../components/common/ActionPillButton";
import { StatusBadge } from "../../components/common/StatusBadge";
import { sessionRecovery } from "../../services/recoveryStorage";
import { useEffect, useState } from "react";
import { StudyLoading } from "../../components/common/StudyLoading";
import { useSessionSubject } from "../auth/AuthGate";
import { useAppStore } from "../../store/useAppStore";
import { AppShell } from "../../components/layout/AppShell";
import {
  adaptiveSelectionKey,
  rememberAssignment,
  bankAttemptKey,
  getPlan,
  independentAttempt,
  taskAction,
  type Plan,
  type Task,
} from "../../services/adaptive";
import { commandKey, lastAttemptKey } from "../../services/ai";
export function LearningSessionView() {
  const subject = useSessionSubject();
  const { navigate, profile } = useAppStore();
  const [plan, setPlan] = useState<Plan | null>(null);
  const [task, setTask] = useState<Task | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const raw = sessionRecovery.getItem(adaptiveSelectionKey(subject));
  useEffect(() => {
    const c = new AbortController();
    if (!raw) return;
    try {
      const selection = JSON.parse(raw);
      getPlan(selection.planId, c.signal)
        .then((p) => {
          if (!c.signal.aborted) {
            setPlan(p);
            const current = p.tasks.find((t) => t.id === selection.taskId) || null;
            if (
              selection.version != null &&
              (p.id !== selection.planId ||
                p.version !== selection.version ||
                current?.attemptId !== selection.attemptId ||
                current?.state !== selection.state)
            ) {
              setTask(null);
              setError(
                "Your plan changed. Return to Learning Journey to check the latest assignment.",
              );
              return;
            }
            setTask(current);
            if (!current)
              setError(
                "This unstarted task was replaced. Return to Learning Journey to choose the current assignment.",
              );
          }
        })
        .catch((e) => {
          if (!c.signal.aborted) setError(e.message);
        });
    } catch {
      setError("Choose the assigned lesson again from Learning Journey.");
    }
    return () => c.abort();
  }, [subject, raw, refresh]);
  function open(p: Plan, t: Task) {
    if (!t.attemptId) return;
    sessionRecovery.setItem(lastAttemptKey(subject), t.attemptId);
    if (["DIAGNOSTIC", "TRANSFER"].includes(t.content.type)) {
      sessionRecovery.setItem(bankAttemptKey(subject), t.attemptId);
      navigate("diagnostic");
    } else {
      sessionRecovery.setItem(
        `bandup_content_selection:${encodeURIComponent(subject)}`,
        JSON.stringify({ id: t.content.id, versionId: t.content.versionId }),
      );
      sessionRecovery.setItem(
        `bandup_assigned_attempt:${encodeURIComponent(subject)}`,
        t.attemptId,
      );
      navigate(t.content.type === "WRITING_TASK_1" ? "writing-task1" : "writing-studio", {
        attempt: t.attemptId,
      });
    }
  }
  async function act(action: "start" | "complete" | "skip") {
    if (!plan || !task) return;
    setBusy(true);
    setError("");
    try {
      let attemptId: string | undefined;
      if (action === "start") {
        const root = `bandup_plan_start:${encodeURIComponent(subject)}:${task.id}`;
        const attempt = await independentAttempt(
          profile.examTrack,
          task.content.id,
          task.content.versionId,
          { session: commandKey(root, "session"), attempt: commandKey(root, "attempt") },
        );
        attemptId = attempt.id;
      }
      const next = await taskAction(
        plan,
        task,
        action,
        commandKey(
          `bandup_task:${encodeURIComponent(subject)}:${task.id}:${action}`,
          String(plan.version),
        ),
        attemptId,
      );
      setPlan(next);
      const updated = next.tasks.find((t) => t.id === task.id)!;
      // A successful command changes the version used when returning from the studio.
      rememberAssignment(subject, next, updated);
      setTask(updated);
      if (action === "start") open(next, updated);
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        setTask(null);
        setRefresh((n) => n + 1);
      }
      setError(e instanceof Error ? e.message : "Check saved lesson state before retrying.");
    } finally {
      setBusy(false);
    }
  }
  if (!raw)
    return (
      <AppShell coachContext="Assigned Lesson">
        <section className="ui-surface flex flex-col items-center text-center gap-4 p-8 sm:p-14">
          <img src="/study/skill_reading_cutout.png" className="w-40" alt="" />
          <h1>{tr("Assigned lesson")}</h1>
          <p>{tr("Choose a lesson in Today to continue.")}</p>
          <ActionPillButton onClick={() => navigate("today")}>
            {tr("Back to Learning Journey")}
          </ActionPillButton>
          <button className="ui-button" onClick={() => navigate("assessment")}>
            {tr("Assessment history")}
          </button>
        </section>
      </AppShell>
    );
  if (!task && !error)
    return (
      <AppShell coachContext="Assigned Lesson">
        <StudyLoading inline>Loading saved lesson…</StudyLoading>
      </AppShell>
    );
  return (
    <AppShell coachContext="Assigned Lesson">
      <section className="ui-surface mx-auto w-full max-w-4xl p-6 sm:p-12 flex flex-col gap-5">
        <span className="text-sm text-[#4664c2]">{tr("Assigned lesson")}</span>
        <h1 className="font-headline text-headline-md">
          {task?.content.title || "Assigned lesson"}
        </h1>
        {error ? <p role="alert">{error}</p> : null}
        <p role="status">
          {task ? (
            <>
              <StatusBadge state={task.state} /> · {task.minutes} {tr("min")}
            </>
          ) : error ? (
            <a href="#today" className="ui-button">
              {tr("Back to Learning Journey")}
            </a>
          ) : (
            "Loading saved lesson…"
          )}
        </p>
        {task ? (
          <>
            <p>
              {tr(
                missionReasons[task.content.reasonCode] ??
                  "Practise this skill in your current lesson.",
              )}
            </p>
            <p>
              {tr(
                "Your attempt and assessment are saved on the server. Reading an explanation or copying a correction does not establish mastery.",
              )}
            </p>
            <div className="flex flex-wrap gap-lg">
              {task.state === "SKIPPED" && (
                <p>
                  {plan?.refreshPending
                    ? "Lesson skipped. Return to Learning Journey to see whether another lesson fits."
                    : "Lesson skipped. No credit was added."}
                </p>
              )}
              {task.state === "READY" && plan?.refreshPending && (
                <p>
                  {tr("Your plan is changing. Return to Learning Journey for the latest lesson.")}
                </p>
              )}
              {task.state === "READY" && !plan?.refreshPending ? (
                <ActionPillButton disabled={busy} onClick={() => act("start")}>
                  {tr("Start independent task")}
                </ActionPillButton>
              ) : null}
              {task.state === "ACTIVE" ? (
                <>
                  <ActionPillButton disabled={busy} onClick={() => open(plan!, task)}>
                    {tr("Resume attempt")}
                  </ActionPillButton>
                  <button className="ui-button" disabled={busy} onClick={() => act("complete")}>
                    {tr("Verify task completion")}
                  </button>
                </>
              ) : null}
              {["READY", "ACTIVE"].includes(task.state) ? (
                <button className="ui-button" disabled={busy} onClick={() => act("skip")}>
                  {tr("Skip task")}
                </button>
              ) : null}
              {task.state === "COMPLETED" ? (
                <p>
                  {tr(
                    "Task completion verified. Mastery is evaluated separately from the full evidence history.",
                  )}
                </p>
              ) : null}
              <button className="ui-button" onClick={() => setRefresh((n) => n + 1)}>
                {tr("Refresh saved progress")}
              </button>
              <button className="ui-button" onClick={() => navigate("today")}>
                {tr("Back to Learning Journey")}
              </button>
            </div>
          </>
        ) : null}
      </section>
    </AppShell>
  );
}
