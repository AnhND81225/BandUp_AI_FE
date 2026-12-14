import { StatusBadge } from "../../components/common/StatusBadge";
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
  const { profile, navigate, selectedDuration, setSelectedDuration } = useAppStore();
  const subject = useSessionSubject();
  const [data, setData] = useState<Dashboard | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    setPlan(null);
    setData(null);
    setError("");
    Promise.all([dashboard(c.signal), todayPlan(Number(selectedDuration), c.signal)])
      .then(([d, p]) => {
        if (!c.signal.aborted) {
          setData(d);
          setPlan(p);
        }
      })
      .catch((e) => {
        if (!c.signal.aborted) setError(e.message);
      });
    return () => c.abort();
  }, [subject, selectedDuration, refresh]);
  async function generate() {
    setBusy(true);
    setError("");
    try {
      const p = await makePlan(Number(selectedDuration), crypto.randomUUID());
      setPlan(p);
      setData(await dashboard());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Check saved plan before retrying.");
    } finally {
      setBusy(false);
    }
  }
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
          <div>
            <span className="journey-eyebrow">ONE STEP AT A TIME</span>
            <h1>Learning Journey</h1>
            <p>Welcome back, {profile.name}. Make a little room for your next step.</p>
          </div>
          <button className="ui-button journey-refresh" onClick={() => setRefresh((n) => n + 1)}>
            Refresh saved data
          </button>
        </header>
        {error ? (
          <p className="journey-error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="journey-overview grid grid-cols-1 xl:grid-cols-12 gap-xl">
          <section className="today-summary xl:col-span-12" aria-label="Study overview">
            <article className="today-stat today-stat-cream">
              <span className="today-stat-label">Your target</span>
              <p>Your destination</p>
              <strong>{profile.targetBand.replace("Band ", "")}</strong>
              <span className="today-stat-footnote">IELTS target · not an assessed score</span>
            </article>
            <article className="today-stat today-stat-blue">
              <span className="today-stat-label">Completed tasks</span>
              <p>Steps you’ve taken</p>
              <strong>{data ? data.completedTaskCount : "—"}</strong>
              <span className="today-stat-footnote">From your learning record</span>
            </article>
            <article className="today-stat today-stat-lilac">
              <span className="today-stat-label">Skills with records</span>
              <p>Practice taking shape</p>
              <strong>
                {data ? data.skills.items.filter((s) => s.measurements.length).length : "—"}
              </strong>
              <span className="today-stat-footnote">With recorded measurements</span>
            </article>
          </section>
          <article className="ui-surface xl:col-span-6 bg-surface border border-border rounded-lg p-xl flex flex-col gap-lg">
            <h2 className="font-title text-title-lg">Skills you’re building</h2>
            {data?.skills.items
              .filter((s) => s.measurements.length)
              .map((s) => (
                <div
                  key={s.id}
                  className="ui-panel bg-background border border-border rounded-md p-md"
                >
                  <h3>{s.label}</h3>
                  <p>
                    <StatusBadge state={s.state} />
                  </p>
                  <details>
                    <summary>Practice evidence</summary>
                    {s.measurements.map((m) => (
                      <p key={m.comparisonKey}>
                        {m.evidenceCount} independent task(s) ·{" "}
                        {m.accuracy === null
                          ? "Unassessed"
                          : `${Math.round(m.accuracy * 100)}% objective accuracy`}{" "}
                        · {m.comparisonKey}
                      </p>
                    ))}
                  </details>
                </div>
              ))}
            {!data?.skills.items.some((s) => s.measurements.length) ? (
              <p>
                No verified baseline yet. Your target band is a goal; it is not an assessed score.
              </p>
            ) : null}
            <button
              className="ui-button text-primary text-left"
              onClick={() => navigate("my-progress")}
            >
              Open Skill Tree
            </button>
          </article>
          <article className="ui-surface xl:col-span-6 bg-surface border border-border rounded-lg p-xl flex flex-col gap-lg">
            <h2 className="font-title text-title-lg">Mistake DNA</h2>
            {data?.mistakes.slice(0, 5).map((m) => (
              <div
                key={m.id}
                className="ui-panel bg-background border border-border rounded-md p-md"
              >
                <h3>{m.patternKey.replaceAll("_", " ")}</h3>
                <p>
                  <StatusBadge state={m.state} /> · {m.attemptCount} distinct attempt(s)
                  {m.provisionalOccurrences ? " · classification needs review" : ""}
                </p>
              </div>
            ))}
            {!data?.mistakes.length ? (
              <p>No recorded patterns yet. This does not establish mastery.</p>
            ) : null}
            <button
              className="ui-button text-primary text-left"
              onClick={() => navigate("mistake-dna")}
            >
              Review recorded mistakes
            </button>
          </article>
        </div>
        <section className="journey-hero" aria-labelledby="journey-next">
          <div className="journey-hero-copy">
            <span className="journey-eyebrow">
              {finished ? "TODAY’S PLAN · COMPLETE" : "YOUR NEXT CHAPTER"}
            </span>
            <h2 id="journey-next">
              {finished
                ? "Look how far you came today."
                : nextTask
                  ? "A small step. Real practice."
                  : "Your journey starts with a little time."}
            </h2>
            <p>
              {finished
                ? "You’ve completed every task in this plan. Revisit your work and take what you learned into your next session."
                : nextTask
                  ? nextTask.content.title
                  : plan?.availability === "NO_ELIGIBLE_REVIEWED_CONTENT"
                    ? "No reviewed task fits this plan yet. Explore available practice while your next step takes shape."
                    : error
                      ? "Your learning record couldn’t be loaded. Refresh saved data before continuing."
                      : !plan
                        ? "Finding your saved plan…"
                        : "Choose the time you have. We’ll check the reviewed task bank for your next session."}
            </p>
            <div className="journey-duration" role="group" aria-label="Time for your next session">
              {(["5", "15", "30", "60"] as StudyDuration[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={selectedDuration === d}
                  onClick={() => setSelectedDuration(d)}
                >
                  {d} min
                </button>
              ))}
            </div>
            <div className="journey-hero-actions">
              {nextTask ? (
                <button className="ui-button journey-primary" onClick={() => openTask(nextTask)}>
                  {nextTask.state === "ACTIVE" ? "Continue learning" : "Start next lesson"}
                  <span aria-hidden="true">↗</span>
                </button>
              ) : null}
              <button
                disabled={busy || (!plan && !error)}
                onClick={generate}
                className={`ui-button ${nextTask ? "journey-secondary" : "journey-primary"}`}
              >
                {busy ? "Planning…" : "Generate / refresh plan"}
              </button>
            </div>
          </div>
          <div
            className="journey-orbit"
            aria-label={
              total
                ? `${completed} of ${total} tasks completed in this plan`
                : "No tasks in the current plan"
            }
          >
            <svg viewBox="0 0 200 200" aria-hidden="true">
              <circle cx="100" cy="100" r="82" className="journey-ring-track" />
              <circle
                cx="100"
                cy="100"
                r="82"
                className="journey-ring-fill"
                pathLength="100"
                strokeDasharray={`${total ? Math.min(100, (completed / total) * 100) : 0} 100`}
              />
            </svg>
            <div>
              <span className="journey-orbit-mark" aria-hidden="true">
                {finished ? "✓" : "↗"}
              </span>
              <strong>{total ? `${completed} / ${total}` : "Your pace"}</strong>
              <span>{total ? "plan tasks complete" : "One lesson at a time"}</span>
            </div>
          </div>
        </section>
        <div className="today-grid grid grid-cols-1 xl:grid-cols-12 gap-xl">
          <section className="journey-path xl:col-span-8" aria-labelledby="journey-path-title">
            <header className="journey-section-heading">
              <span className="journey-eyebrow">THE PATH AHEAD</span>
              <h2 id="journey-path-title">Your next steps</h2>
              <p>
                {plan?.studyDate
                  ? `${plan.studyDate} · ${plan.duration} minutes · ${plan.timezone}`
                  : "A focused session, built around you."}
              </p>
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
                      <p>{task.content.reasonCode.replaceAll("_", " ").toLowerCase()}</p>
                      {task.content.evidenceIds.length ? (
                        <p className="journey-evidence">
                          Based on {task.content.evidenceIds.length} recorded mistake pattern(s).
                        </p>
                      ) : null}
                      {task.state !== "SKIPPED" ? (
                        <button className="ui-button" onClick={() => openTask(task)}>
                          {task.state === "COMPLETED"
                            ? "View saved lesson"
                            : "Open assigned lesson"}
                        </button>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <div className="journey-empty">
                <span aria-hidden="true">↗</span>
                <h3>
                  {error
                    ? "Your path is still here."
                    : !plan
                      ? "Finding your next steps…"
                      : "Every journey has a first step."}
                </h3>
                <p>
                  {error
                    ? "Refresh your saved data to see it again."
                    : plan?.availability === "NO_ELIGIBLE_REVIEWED_CONTENT"
                      ? "No eligible reviewed tasks are available for this plan. Browse practice or revisit your diagnostic."
                      : "Generate a plan to explore available reviewed tasks. Start with a diagnostic if you’re new."}
                </p>
                <button className="ui-button" onClick={() => navigate("diagnostic")}>
                  Diagnostic history / retake
                </button>
              </div>
            )}
            <button className="ui-button journey-browse" onClick={() => navigate("learning-hub")}>
              Browse reviewed practice <span aria-hidden="true">↗</span>
            </button>
            {total ? (
              <button className="ui-button journey-browse" onClick={() => navigate("diagnostic")}>
                Diagnostic history / retake
              </button>
            ) : null}
          </section>
          <aside
            className="journey-milestones xl:col-span-4"
            aria-labelledby="journey-milestone-title"
          >
            <span className="journey-eyebrow">MOMENTS THAT MATTER</span>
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
                <h3>{data ? "Make room for your first milestone." : "Your record comes first."}</h3>
                <p>
                  {data
                    ? "As independent practice builds evidence, recorded skill milestones will appear here."
                    : "Milestones will appear when your learning record is available."}
                </p>
              </div>
            )}
            <button className="ui-button" onClick={() => navigate("my-progress")}>
              Explore your progress
            </button>
          </aside>
        </div>
        <details className="journey-record">
          <summary>About your learning record</summary>
          <p>
            {data?.projection.asOf
              ? `Evidence as of ${new Date(data.projection.asOf).toLocaleString()}`
              : "No assessed learning evidence yet."}{" "}
            <StatusBadge state={data?.projection.status} />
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
