import { sessionRecovery } from "../../services/recoveryStorage";
import { useEffect, useState } from "react";
import { AppShell } from "../../components/layout/AppShell";
import { SafeImage } from "../../components/common/SafeImage";
import { ASSETS } from "../../data/assets";
import { useAppStore } from "../../store/useAppStore";
import { useSessionSubject } from "../auth/AuthGate";
import {
  dashboard,
  todayPlan,
  makePlan,
  adaptiveSelectionKey,
  type Dashboard,
  type Plan,
} from "../../services/adaptive";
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
  return (
    <AppShell coachContext="Today's Plan">
      <div className="today-dashboard">
        <section className="today-heading flex flex-col gap-lg">
          <header>
            <span className="font-label text-primary">YOUR LEARNING DAY</span>
            <h1 className="font-headline text-headline-lg">Today’s Plan</h1>
            <p>Welcome, {profile.name}. Choose the time you have today.</p>
          </header>
          <div className="today-duration flex flex-wrap gap-sm">
            {(["5", "15", "30", "60"] as StudyDuration[]).map((d) => (
              <button
                key={d}
                aria-pressed={selectedDuration === d}
                onClick={() => setSelectedDuration(d)}
                className={`ui-button border border-border rounded-full px-lg py-sm ${selectedDuration === d ? "bg-primary text-on-primary" : "bg-surface"}`}
              >
                {d} min
              </button>
            ))}
            <button
              disabled={busy}
              onClick={generate}
              className="ui-button bg-primary text-on-primary rounded px-lg py-sm"
            >
              {busy ? "Planning…" : "Generate / refresh plan"}
            </button>
            <button className="ui-button" onClick={() => setRefresh((n) => n + 1)}>
              Refresh saved data
            </button>
          </div>
          {error ? <p role="alert">{error}</p> : null}
          <p role="status">
            {data?.projection.asOf
              ? `Evidence as of ${new Date(data.projection.asOf).toLocaleString()}`
              : "No assessed learning evidence yet."}{" "}
            · {data?.projection.status}
          </p>
        </section>
        <div className="today-grid grid grid-cols-1 xl:grid-cols-12 gap-xl">
          <article className="today-hero ui-surface xl:col-span-12 bg-surface border border-border rounded-lg p-xl grid md:grid-cols-12 gap-lg">
            <div className="today-hero-copy md:col-span-8 flex flex-col gap-lg">
              <h2 className="font-headline text-headline-md">
                {plan?.tasks.length ? `${plan.duration}-minute study plan` : "Start with evidence"}
              </h2>
              <p>
                {plan?.availability === "NO_ELIGIBLE_REVIEWED_CONTENT"
                  ? "No reviewed task fits this plan yet. Your progress has not been changed. You can browse available writing practice."
                  : plan?.availability === "NOT_GENERATED"
                    ? "Generate a plan to check the reviewed task bank. New learners begin with a diagnostic."
                    : "Complete the assigned tasks independently. Assisted correction and mastery are tracked separately."}
              </p>
              {plan?.refreshPending ? (
                <p role="status">
                  Plan refresh pending. Your active and completed work stays saved.
                </p>
              ) : null}
              {plan?.updatedAt ? (
                <p>Plan updated {new Date(plan.updatedAt).toLocaleString()}</p>
              ) : null}
              {plan?.studyDate ? (
                <p>
                  {plan.studyDate} · {plan.timezone} · {plan.completedTasks}/{plan.tasks.length}{" "}
                  tasks completed
                </p>
              ) : null}
              {plan?.tasks.map((task) => (
                <div
                  key={task.id}
                  className="today-assigned-task ui-panel p-md border border-border rounded-md flex flex-col gap-sm"
                >
                  <h3 className="font-title text-title-lg">{task.content.title}</h3>
                  <p>
                    {task.minutes} min · {task.state} ·{" "}
                    {task.content.reasonCode.replaceAll("_", " ").toLowerCase()}
                  </p>
                  {task.content.evidenceIds.length ? (
                    <p>Based on {task.content.evidenceIds.length} recorded mistake pattern(s).</p>
                  ) : null}
                  {task.state !== "SKIPPED" ? (
                    <button
                      className="ui-button text-primary text-left"
                      onClick={() => {
                        sessionRecovery.setItem(
                          adaptiveSelectionKey(subject),
                          JSON.stringify({ planId: plan.id, taskId: task.id }),
                        );
                        navigate("learning-session");
                      }}
                    >
                      {task.state === "COMPLETED" ? "View saved lesson" : "Open assigned lesson"}
                    </button>
                  ) : null}
                </div>
              ))}
              <div className="flex gap-lg">
                <button className="ui-button text-primary" onClick={() => navigate("diagnostic")}>
                  Diagnostic history / retake
                </button>
                <button className="ui-button text-primary" onClick={() => navigate("learning-hub")}>
                  Browse reviewed practice
                </button>
              </div>
            </div>
            <SafeImage
              src={ASSETS.todayIllustration}
              alt="Study notebook"
              fallbackIcon="menu_book"
              className="today-hero-image md:col-span-4 w-full max-w-[280px] h-48 rounded-md object-cover"
            />
          </article>
          <section className="today-summary xl:col-span-12" aria-label="Study overview">
            <article className="today-stat today-stat-cream">
              <span className="today-stat-label">Your target</span>
              <p>A goal you set</p>
              <strong>{profile.targetBand.replace("Band ", "")}</strong>
              <span className="today-stat-footnote">IELTS target · not an assessed score</span>
            </article>
            <article className="today-stat today-stat-blue">
              <span className="today-stat-label">Completed tasks</span>
              <p>Saved learning activity</p>
              <strong>{data ? data.completedTaskCount : "—"}</strong>
              <span className="today-stat-footnote">From your learning record</span>
            </article>
            <article className="today-stat today-stat-lilac">
              <span className="today-stat-label">Assessed sub-skills</span>
              <p>Evidence before progress</p>
              <strong>
                {data ? data.skills.items.filter((s) => s.measurements.length).length : "—"}
              </strong>
              <span className="today-stat-footnote">With recorded measurements</span>
            </article>
          </section>
          <article className="ui-surface xl:col-span-6 bg-surface border border-border rounded-lg p-xl flex flex-col gap-lg">
            <h2 className="font-title text-title-lg">Priority Skills</h2>
            {data?.skills.items
              .filter((s) => s.measurements.length)
              .map((s) => (
                <div
                  key={s.id}
                  className="ui-panel bg-background border border-border rounded-md p-md"
                >
                  <h3>{s.label}</h3>
                  <p>{s.state.replaceAll("_", " ")}</p>
                  {s.measurements.map((m) => (
                    <p key={m.comparisonKey}>
                      {m.evidenceCount} independent task(s) ·{" "}
                      {m.accuracy === null
                        ? "Unassessed"
                        : `${Math.round(m.accuracy * 100)}% objective accuracy`}{" "}
                      · {m.comparisonKey}
                    </p>
                  ))}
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
                  {m.state} · {m.attemptCount} distinct attempt(s)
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
      </div>
    </AppShell>
  );
}
