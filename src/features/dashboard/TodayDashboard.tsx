import { attempts, patternLabel, skillLabel } from "../mistakes/labels";
import { ActionPillButton } from "../../components/common/ActionPillButton";
import { displayLabel, StatusBadge } from "../../components/common/StatusBadge";
import { sessionRecovery } from "../../services/recoveryStorage";
import { useEffect, useState } from "react";
import { AppShell } from "../../components/layout/AppShell";
import { useAppStore } from "../../store/useAppStore";
import { useSessionSubject } from "../auth/AuthGate";
import {
  dashboard,
  todayPlan,
  makePlan,
  adaptiveSelectionKey,
  type Dashboard,
  type Plan,
  type Task,
} from "../../services/adaptive";
import "./journey.css";
import type { StudyDuration } from "../../types/bandup";
export function TodayDashboard() {
  const subject = useSessionSubject();
  return <Journey key={subject} subject={subject} />;
}

function Journey({ subject }: { subject: string }) {
  const { profile, navigate, selectedDuration, setSelectedDuration } = useAppStore();
  const [data, setData] = useState<Dashboard | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [recordError, setRecordError] = useState("");
  const [planError, setPlanError] = useState("");
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [recordRefresh, setRecordRefresh] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    setRecordError("");
    setData(null);
    dashboard(c.signal)
      .then((d) => {
        if (!c.signal.aborted) setData(d);
      })
      .catch((e) => {
        if (!c.signal.aborted) setRecordError(e.message);
      });
    return () => c.abort();
  }, [refresh, recordRefresh]);

  useEffect(() => {
    const c = new AbortController();
    setPlan(null);
    setPlanError("");
    todayPlan(Number(selectedDuration), c.signal)
      .then((p) => {
        if (!c.signal.aborted) setPlan(p);
      })
      .catch((e) => {
        if (!c.signal.aborted) setPlanError(e.message);
      });
    return () => c.abort();
  }, [selectedDuration, refresh]);

  async function generate() {
    setBusy(true);
    setPlanError("");
    try {
      const p = await makePlan(Number(selectedDuration), crypto.randomUUID());
      setPlan(p);
      setRecordRefresh((n) => n + 1);
    } catch (e) {
      setPlanError(e instanceof Error ? e.message : "Check saved plan before retrying.");
    } finally {
      setBusy(false);
    }
  }
  const measured = data?.skills.items.filter((s) => s.measurements.length);
  const recordMessage = recordError ? "Learning record unavailable" : "Loading…";
  const nextTask =
    plan?.tasks.find((task) => task.state === "ACTIVE") ??
    plan?.tasks.find((task) => task.state === "READY");
  const completed = plan?.completedTasks ?? 0;
  const total = plan?.tasks.length ?? 0;
  const finished = total > 0 && completed === total;
  const milestones =
    data?.skills.items.flatMap((skill) =>
      (skill.achievements ?? []).map((achievement) => ({
        ...achievement,
        label: skill.label,
        skillId: skill.id,
      })),
    ) ?? [];
  function openTask(task: Task) {
    sessionRecovery.setItem(
      adaptiveSelectionKey(subject),
      JSON.stringify({ planId: plan?.id, taskId: task.id }),
    );
    navigate("learning-session");
  }
  return (
    <AppShell coachContext="Learning Journey">
      <div className="today-dashboard learning-journey">
        <header className="journey-heading">
          <h1>Learning Journey</h1>
          <button
            className="ui-button journey-refresh"
            disabled={busy}
            aria-label="Refresh saved data"
            onClick={() => setRefresh((n) => n + 1)}
          >
            Refresh
          </button>
        </header>
        {recordError && (
          <p role="alert" className="journey-error">
            {recordError}
          </p>
        )}
        {planError && (
          <p role="alert" className="journey-error">
            {planError}
          </p>
        )}
        <section className="journey-overview today-summary" aria-label="Study overview">
          <article className="today-stat today-stat-cream">
            <span className="today-stat-label">Target band</span>
            <strong>{profile.targetBand.replace("Band ", "")}</strong>
          </article>
          <article className="today-stat today-stat-blue">
            <span className="today-stat-label">Tasks done</span>
            <strong>{data?.completedTaskCount ?? "—"}</strong>
          </article>
          <article className="today-stat today-stat-lilac">
            <span className="today-stat-label">Skills tracked</span>
            <strong>{measured?.length ?? "—"}</strong>
          </article>
        </section>
        <section className="journey-hero" aria-labelledby="journey-next">
          <div className="journey-hero-copy">
            <h2 id="journey-next">
              {finished ? "Today’s plan is complete" : nextTask ? "Next lesson" : "Study plan"}
            </h2>
            <p>
              {finished
                ? "Choose a duration to start a new plan."
                : nextTask
                  ? nextTask.content.title
                  : plan?.availability === "NO_ELIGIBLE_REVIEWED_CONTENT"
                    ? "No reviewed task fits this plan yet. Try the Learning Hub."
                    : planError
                      ? "Refresh to check your saved plan."
                      : !plan
                        ? "Finding your saved plan…"
                        : "Choose a session length."}
            </p>
            <div className="journey-duration" role="group" aria-label="Time for your next session">
              {(["5", "15", "30", "60"] as StudyDuration[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  disabled={busy}
                  aria-pressed={selectedDuration === d}
                  onClick={() => setSelectedDuration(d)}
                >
                  {d} min
                </button>
              ))}
            </div>
            <div className="journey-hero-actions">
              {nextTask ? (
                <ActionPillButton disabled={busy} onClick={() => openTask(nextTask)}>
                  {nextTask.state === "ACTIVE" ? "Continue learning" : "Start next lesson"}
                </ActionPillButton>
              ) : null}
              <ActionPillButton
                disabled={busy || !plan}
                onClick={generate}
                tone={nextTask ? "secondary" : "dark"}
              >
                {busy ? "Planning…" : "Generate / refresh plan"}
              </ActionPillButton>
            </div>
          </div>
          {total > 0 && (
            <div
              className="journey-orbit"
              role="img"
              aria-label={`${completed} of ${total} tasks completed in this plan`}
            >
              <svg viewBox="0 0 200 200" aria-hidden="true">
                <circle cx="100" cy="100" r="82" className="journey-ring-track" />
                <circle
                  cx="100"
                  cy="100"
                  r="82"
                  className="journey-ring-fill"
                  pathLength="100"
                  strokeDasharray={`${Math.min(100, (completed / total) * 100)} 100`}
                />
              </svg>
              <strong>
                {completed} / {total}
              </strong>
              <span>plan tasks complete</span>
            </div>
          )}
        </section>
        <div className="today-grid">
          <section className="journey-path" aria-labelledby="journey-path-title">
            <header className="journey-section-heading">
              <h2 id="journey-path-title">{total ? "Your next steps" : "More practice"}</h2>
              {plan?.studyDate && (
                <p>
                  {plan.studyDate} · {plan.duration} minutes · {plan.timezone}
                </p>
              )}
            </header>
            {plan?.refreshPending ? (
              <p role="status">Plan refresh pending. Your active and completed work stays saved.</p>
            ) : null}
            {plan?.tasks.length ? (
              <ol className="journey-steps">
                {plan.tasks.map((task, index) => (
                  <li
                    key={task.id}
                    className={`journey-step is-${task.state.toLowerCase()} ${task.id === nextTask?.id ? "is-next" : ""}`}
                  >
                    <span className="journey-step-marker" aria-hidden="true">
                      {task.state === "COMPLETED" ? "✓" : String(index + 1).padStart(2, "0")}
                    </span>
                    <div className="journey-step-content">
                      <span className="journey-task-state">
                        {task.state === "COMPLETED"
                          ? "Completed"
                          : task.state === "ACTIVE"
                            ? "In progress"
                            : task.state === "SKIPPED"
                              ? "Skipped"
                              : task.id === nextTask?.id
                                ? "Up next"
                                : "Ready when you are"}{" "}
                        · {task.minutes} min
                      </span>
                      <h3>{task.content.title}</h3>
                      <p>{displayLabel(task.content.reasonCode)}</p>
                      {task.content.evidenceIds.length ? (
                        <p className="journey-evidence">
                          Based on {task.content.evidenceIds.length} recorded{" "}
                          {task.content.evidenceIds.length === 1 ? "pattern" : "patterns"}.
                        </p>
                      ) : null}
                      {task.state !== "SKIPPED" ? (
                        <button
                          className="ui-button"
                          disabled={busy}
                          onClick={() => openTask(task)}
                        >
                          {task.state === "COMPLETED"
                            ? "View saved lesson"
                            : "Open assigned lesson"}
                        </button>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ol>
            ) : null}
            <div className="ui-actions mt-md">
              <button className="ui-button journey-browse" onClick={() => navigate("learning-hub")}>
                Browse reviewed practice <span aria-hidden="true">↗</span>
              </button>
              <button className="ui-button journey-browse" onClick={() => navigate("diagnostic")}>
                Diagnostic history
              </button>
            </div>
          </section>
          <div className="journey-insights">
            <section className="ui-surface">
              <h2>Skills you’re building</h2>
              {measured?.slice(0, 3).map((s) => (
                <div key={s.id} className="journey-insight">
                  <strong>{s.label}</strong>
                  <StatusBadge state={s.state} />
                </div>
              ))}
              {!measured?.length && (
                <p>
                  {data
                    ? "Complete an independent assessment to track your skills."
                    : recordMessage}
                </p>
              )}
              <button className="ui-button text-primary" onClick={() => navigate("my-progress")}>
                View My Progress
              </button>
            </section>
            <section className="ui-surface">
              <h2>Mistake DNA</h2>
              {data?.mistakes.slice(0, 3).map((m) => (
                <div key={m.id} className="journey-insight">
                  <strong>{patternLabel(m.patternKey)}</strong>
                  <StatusBadge state={m.state} />
                  <p>
                    {skillLabel(m.skillId)} · {attempts(m.attemptCount)}
                    {m.provisionalOccurrences ? " · Provisional" : ""}
                  </p>
                </div>
              ))}
              {!data?.mistakes.length && (
                <p>{data ? "No recorded patterns yet." : recordMessage}</p>
              )}
              <button className="ui-button text-primary" onClick={() => navigate("mistake-dna")}>
                Review recorded mistakes
              </button>
            </section>
            <aside className="journey-milestones" aria-labelledby="journey-milestone-title">
              <h2 id="journey-milestone-title">Your milestones</h2>
              {milestones.length ? (
                <ul>
                  {milestones.map((milestone) => (
                    <li
                      key={`${milestone.skillId}:${milestone.comparisonKey}:${milestone.achievedAt}`}
                    >
                      <span aria-hidden="true">✧</span>
                      <div>
                        <strong>{milestone.label}</strong>
                        <p>
                          Recorded milestone · {new Date(milestone.achievedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="journey-milestone-empty">
                  <span aria-hidden="true">✧</span>
                  <h3>
                    {data
                      ? "No milestones yet"
                      : recordError
                        ? "Learning record unavailable"
                        : "Loading milestones…"}
                  </h3>
                  {data && <p>Milestones reflect independent practice.</p>}
                </div>
              )}
              <button className="ui-button" onClick={() => navigate("my-progress")}>
                Explore your progress
              </button>
            </aside>
          </div>
        </div>
        <details className="journey-record">
          <summary>About your learning record</summary>
          <p>
            {data?.projection.asOf
              ? `Evidence as of ${new Date(data.projection.asOf).toLocaleString()}`
              : data
                ? "No assessed learning evidence yet."
                : recordMessage}{" "}
            {data && <StatusBadge state={data.projection.status} />}
          </p>
          <p>
            Completed tasks track activity. Assisted correction and independently assessed mastery
            are tracked separately.
          </p>
          {plan?.updatedAt ? <p>Plan updated {new Date(plan.updatedAt).toLocaleString()}</p> : null}
        </details>
      </div>
    </AppShell>
  );
}
