import { recommendation } from "../../services/nextAction";
import { Award, Check, ChevronDown, RefreshCw } from "lucide-react";
import { api } from "../../services/api";
import { GrammarLink } from "../knowledge/Grammar";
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
  studyWeek,
  studyDate,
  todayPlan,
  makePlan,
  adaptiveSelectionKey,
  type Dashboard,
  type Roadmap,
  type Plan,
  type Task,
} from "../../services/adaptive";
import "./journey.css";
import type { StudyDuration } from "../../types/bandup";
const missionReasons: Record<string, string> = {
  BASELINE_REQUIRED: "Find out which skills to practise first.",
  INDEPENDENT_TRANSFER_DUE: "Try a new question on a mistake you made earlier.",
  PREREQUISITE_MASTERY_UNLOCKED: "You’ve built the skills needed for this lesson.",
  SUPPORTED_SKILL_GAP: "Your recent results suggest more practice here.",
  COVERAGE_PRACTICE: "Broaden your practice with a new exercise.",
};
const phaseOrder = ["DIAGNOSTIC", "PRACTICE", "CHECK", "TIMED"];
function scheduleLabel(plan: Roadmap) {
  if (plan.dateStatus === "TODAY") return "Your exam is today. Give yourself time to rest.";
  if (plan.dateStatus === "EXPIRED") return "Your exam date has passed. Update it to plan ahead.";
  const deadline = plan.examDate
    ? "Exam on " + studyDate(plan.examDate) + " " + plan.examDate.slice(0, 4)
    : "Weekly plan";
  return plan.dailyMinutes + " min a day · " + deadline;
}

function StudyWeek({
  activity,
  trend = [],
}: {
  activity: NonNullable<Dashboard["activity"]>;
  trend: Dashboard["trend"];
}) {
  const [selected, setSelected] = useState<string>();
  const { today, currentDays, bestDays, studyDays, recentDates } = activity;
  const { days, summaries } = studyWeek(activity, trend);
  const recorded = recentDates.includes(today);
  const detail = summaries.find((row) => row.studyDate === selected) ?? summaries[0];
  return (
    <div className="study-week">
      <div>
        <h3>
          {currentDays
            ? currentDays + "-day streak"
            : studyDays
              ? "Start a new streak"
              : "Your first study day"}
        </h3>
        <p>
          {!studyDays
            ? "Submit a task for assessment to start your streak."
            : recorded
              ? "Today counts. Well done!"
              : currentDays
                ? "Submit a task today to keep your streak."
                : "Each day with an assessed task counts once."}
        </p>
      </div>
      <div className="study-calendar">
        {studyDays > 0 && (
          <p>
            <strong>{recentDates.length} of 7 days studied</strong>
            {activity.previousStudyDays != null && (
              <small> · {activity.previousStudyDays} in the previous 7 days</small>
            )}
          </p>
        )}
        <ol aria-label="Last seven study days">
          {days.map((day) => {
            const active = recentDates.includes(day);
            const summary = summaries.find((row) => row.studyDate === day);
            const label =
              studyDate(day) +
              (day === today ? ", today" : "") +
              (active ? ", assessed practice" : ", no assessment recorded");
            return (
              <li key={day} aria-current={day === today ? "date" : undefined} title={label}>
                <span className="sr-only">{label}</span>
                <span aria-hidden="true">
                  {day === today
                    ? "Today"
                    : new Date(day + "T00:00:00Z").toLocaleDateString("en-GB", {
                        weekday: "short",
                        timeZone: "UTC",
                      })}
                </span>
                {summary ? (
                  <button
                    type="button"
                    className="day-mark practiced"
                    aria-label={"View practice for " + studyDate(day)}
                    aria-pressed={detail === summary}
                    onClick={() => setSelected(day)}
                  >
                    <Check size={15} strokeWidth={3} aria-hidden />
                  </button>
                ) : (
                  <span aria-hidden="true" className={active ? "day-mark practiced" : "day-mark"}>
                    {active ? <Check size={15} strokeWidth={3} /> : Number(day.slice(-2))}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
        {detail && (
          <div className="study-day-detail" role="status">
            <strong>
              {studyDate(detail.studyDate)} · {attempts(detail.submittedAttemptCount)}
            </strong>
            {!!detail.skillIds?.length && (
              <span>{detail.skillIds.map(skillLabel).join(" · ")}</span>
            )}
          </div>
        )}
      </div>
      {studyDays > 0 && (
        <small>
          Best streak · {bestDays} {bestDays === 1 ? "day" : "days"} · {studyDays} total study{" "}
          {studyDays === 1 ? "day" : "days"}
        </small>
      )}
    </div>
  );
}
function PracticeSamples({ samples }: { samples: NonNullable<Dashboard["practiceSamples"]> }) {
  const { navigate } = useAppStore();
  return (
    <details className="journey-samples">
      <summary>Practice in all four skills</summary>
      <p>
        First independent exercises only. Writing and Speaking offer feedback without an entry
        score.
      </p>
      {(["reading", "listening", "writing", "speaking"] as const).map((skill) => {
        const row = samples.find((item) => item.skillId === skill);
        return (
          <div className="journey-step" key={skill}>
            <button className="ui-button" onClick={() => navigate(`${skill}-studio`)}>
              {displayLabel(skill)}
            </button>
            <span>
              {row
                ? row.correct +
                  " of " +
                  row.answered +
                  " correct · " +
                  (row.questions - row.answered) +
                  " skipped"
                : skill === "writing" || skill === "speaking"
                  ? "Feedback only"
                  : "No result yet"}
            </span>
          </div>
        );
      })}
    </details>
  );
}

import { DailyNote } from "../settings/StudyReminder";
import { StudyFocus, focusTip } from "./StudyFocus";
export function TodayDashboard() {
  const subject = useSessionSubject();
  const track = useAppStore().profile.examTrack;
  return <Journey key={subject + "|" + track} subject={subject} />;
}

function Journey({ subject }: { subject: string }) {
  const { profile, navigate, selectedDuration, setSelectedDuration } = useAppStore();
  const [data, setData] = useState<Dashboard | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [recordError, setRecordError] = useState("");
  const [planError, setPlanError] = useState("");
  const [updateNote, setUpdateNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [recordRefresh, setRecordRefresh] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    setRecordError("");
    setData(null);
    dashboard(c.signal, Number(selectedDuration))
      .then((d) => {
        if (!c.signal.aborted) setData(d);
      })
      .catch((e) => {
        if (!c.signal.aborted) setRecordError(e.message);
      });
    return () => c.abort();
  }, [refresh, recordRefresh, selectedDuration]);

  useEffect(() => {
    const c = new AbortController();
    setPlan(null);
    setUpdateNote("");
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

  useEffect(() => {
    if (!plan?.refreshPending || busy || plan.duration !== Number(selectedDuration)) return;
    const controller = new AbortController();
    const { signal } = controller;
    let timer: number;
    let remaining = 5;
    async function check() {
      try {
        const latest = await todayPlan(Number(selectedDuration), signal);
        if (signal.aborted) return;
        if (!latest.refreshPending || latest.id !== plan?.id) {
          setPlan(latest);
          setUpdateNote(
            latest.id === plan?.id && latest.version !== plan?.version
              ? "Your remaining lessons have been updated."
              : "",
          );
          setRecordRefresh((n) => n + 1);
          return;
        }
        if (--remaining > 0) {
          timer = window.setTimeout(check, 3000);
          return;
        }
      } catch {
        if (signal.aborted) return;
      }
      setUpdateNote("Still waiting for your updated plan. Refresh to check again.");
    }
    timer = window.setTimeout(check, 2000);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [plan, selectedDuration, busy, refresh]);

  async function generate() {
    setUpdateNote("");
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
  const mission = plan?.mission;
  const nextTask = mission
    ? plan?.tasks.find((t) => t.id === mission.nextTaskId)
    : (plan?.tasks.find((task) => task.state === "ACTIVE") ??
      plan?.tasks.find((task) => task.state === "READY"));
  const advice = data && plan ? recommendation(data, plan, nextTask) : null;
  const restricted = advice === "refresh" || !data;
  const completed = plan?.completedTasks ?? 0;
  const total = plan?.tasks.length ?? 0;
  const assigned = total - (mission?.skippedTasks ?? 0);
  const finished = assigned > 0 && completed === assigned && !plan?.refreshPending;
  const milestones = (data?.skills.items ?? [])
    .flatMap((skill) =>
      (skill.achievements ?? []).map((achievement) => ({
        ...achievement,
        label: skill.label,
        skillId: skill.id,
      })),
    )
    .sort((a, b) => Date.parse(b.achievedAt) - Date.parse(a.achievedAt));
  function openTask(task: Task) {
    sessionRecovery.setItem(
      adaptiveSelectionKey(subject),
      JSON.stringify({
        planId: plan?.id,
        taskId: task.id,
        version: plan?.version,
        attemptId: task.attemptId,
        state: task.state,
      }),
    );
    navigate("learning-session");
  }
  const diagnostic = useHistory("/practice/diagnostics", refresh);
  const exams = useHistory("/practice/exams", refresh);
  const skills = measured?.filter((s) =>
    s.measurements.some(
      (m) => m.evidenceCount > 0 && m.comparisonKey.startsWith(profile.examTrack + "|"),
    ),
  );
  const baseline = data?.baseline;
  const stages = [
    {
      title: "Find your starting point",
      goal: "Answer a diagnostic on your own. Your first scored answers show which skills to practise.",
      done: baseline ? baseline.length > 0 : undefined,
      action: diagnostic?.some((t) => t.state === "DRAFT") ? "Resume a check" : "Open diagnostic",
      open: () => navigate("diagnostic"),
    },
    {
      title: "Build your foundation",
      goal: "Finish one lesson in your study plan.",
      done: completed > 0 || (data ? data.completedTaskCount > 0 : undefined),
    },
    {
      title: "Put your skills to the test",
      goal: "Complete an independent check to record your first skill result.",
      done: skills && skills.length > 0,
      action: "Open Skill Tree",
      open: () => navigate("my-progress"),
    },
    {
      title: "Practise under exam conditions",
      goal: "Submit a timed practice exam. You can review your results in Exam Center.",
      done: exams?.some((t) => t.state === "SUBMITTED"),
      action: exams?.some((t) => t.state === "ACTIVE")
        ? "Resume in Exam Center"
        : "Open Exam Center",
      open: () => navigate("exam-center"),
    },
  ];
  const roadmap = data?.roadmap;
  const scheduledStage = phaseOrder.indexOf(roadmap?.phases[0]?.stage ?? "");
  const first = stages.findIndex((s) => s.done === false);
  function suggestedStage() {
    if (exams?.some((t) => t.state === "ACTIVE")) return 3;
    if (nextTask?.state === "ACTIVE" || finished) return 1;
    if (roadmap?.dateStatus === "TODAY") return -1;
    if (nextTask || mission?.skippedTasks) return 1;
    if (scheduledStage >= 0) return scheduledStage;
    return first < 0 ? 1 : first;
  }
  const current = suggestedStage();
  const knownStages = stages.every((stage) => stage.done !== undefined);
  const reached = stages.filter((stage) => stage.done).length;
  const inExam = exams?.some((t) => t.state === "ACTIVE");
  const lesson =
    nextTask && !restricted && !inExam && (!plan?.refreshPending || nextTask.state === "ACTIVE")
      ? nextTask.content
      : undefined;
  const [selected, setSelected] = useState<number | null>(null);
  const expanded = selected ?? current;
  const blocked = plan?.availability === "NO_ELIGIBLE_REVIEWED_CONTENT";
  return (
    <AppShell
      coachContext="Learning Journey"
      coachInsightTitle={lesson ? "Your next lesson" : "Choose a stage"}
      referenceTopic={lesson ? skillLabel(lesson.skillId) : undefined}
      coachPrompt={
        data?.roadmap?.focusSkill && !restricted
          ? "Use my saved writing to explain how I can practise " +
            skillLabel(data.roadmap.focusSkill) +
            ". Suggest one exercise without giving the answer."
          : undefined
      }
      coachInsightBody={
        (lesson &&
          (lesson.repeatedMistake
            ? "Practise " +
              skillLabel(lesson.skillId) +
              " without hints. After submitting, compare your answer with your earlier work."
            : missionReasons[lesson.reasonCode])) ??
        focusTip(data) ??
        "You can revisit any stage. Open your study plan to choose a lesson that fits your time."
      }
    >
      <div className="learning-journey">
        <header className="journey-heading">
          <h1>Learning Journey</h1>
          <button
            className="ui-button"
            disabled={busy}
            aria-label="Refresh saved data"
            onClick={() => setRefresh((n) => n + 1)}
          >
            <RefreshCw size={15} />
            Refresh
          </button>
        </header>
        {exams && !exams.some((t) => t.state === "ACTIVE") && <DailyNote subject={subject} />}
        <section className="journey-hero" aria-label="Study goal">
          <div>
            <span>{profile.examTrack} IELTS · Your goal</span>
            <h2>
              Road to Band{" "}
              {roadmap?.targetBand.toFixed(1) ?? profile.targetBand.replace("Band ", "")}
            </h2>
            <p>{roadmap ? scheduleLabel(roadmap) : "Choose any of the four stages to begin."}</p>
            {knownStages && (
              <div className="journey-track">
                <div aria-hidden="true">
                  {stages.map((stage) => (
                    <i key={stage.title} className={stage.done ? "reached" : ""} />
                  ))}
                </div>
                <small>{reached} of 4 milestones reached</small>
              </div>
            )}
            {stages.every((s) => s.done) && (
              <p>All four milestones reached. Keep practising and review your results.</p>
            )}
            {roadmap && (
              <button className="ui-button journey-edit" onClick={() => navigate("settings")}>
                Edit study goal
              </button>
            )}
          </div>
          <svg aria-hidden="true" viewBox="0 0 360 170" className="journey-landscape">
            <circle cx="240" cy="63" r="38" fill="#ffce78" />
            <path fill="#cbc5f7" d="M0 170 100 71 142 108 190 58 241 102 317 42 390 102V170Z" />
            <path fill="#998ce7" d="M50 170 167 77 198 95 262 47 415 159V170Z" />
            <path fill="#6a58c4" d="M58 170Q130 117 200 111T360 79V170Z" />
            <path fill="#433685" d="M100 170Q213 118 360 129V170Z" />
            <path
              fill="#fff5d8"
              d="M145 170C290 130 130 126 218 101Q289 81 262 47Q305 82 226 105C147 129 322 125 203 170Z"
            />
            <path stroke="#352a6b" strokeWidth="3" d="M262 48V9" />
            <path fill="#e55752" d="M263 8q16 -7 33 2l-6 7 6 9q-15 -9 -33 -1Z" />
          </svg>
        </section>

        {recordError && <p role="alert">{recordError}</p>}
        {planError && <p role="alert">{planError}</p>}
        {(updateNote || plan?.refreshPending) && (
          <p role="status">{updateNote || "Updating upcoming lessons. Your work is saved."}</p>
        )}
        {exams && !inExam && advice === "refresh" && (
          <section className="journey-next" role="status">
            <div>
              <strong>Check your latest progress</strong>
              <h3>Your learning record is updating</h3>
              <p>Refresh before choosing your next lesson.</p>
            </div>
            <button className="ui-button" onClick={() => setRefresh((n) => n + 1)}>
              Reload journey
            </button>
          </section>
        )}
        {exams && !inExam && advice && typeof advice === "object" && (
          <section className="journey-next" aria-label="Daily mission">
            <div>
              <strong>{finished ? "Plan complete · Optional practice" : "Your next step"}</strong>
              <h3>{advice.title}</h3>
              <p>{advice.body}</p>
              {blocked && <p>No reviewed lesson fits this session yet.</p>}
            </div>
            {advice.href ? (
              <a className="ui-button" href={advice.href}>
                {advice.label}
              </a>
            ) : (
              <button
                className="ui-button"
                onClick={() => {
                  setSelected(1);
                  requestAnimationFrame(() =>
                    document
                      .querySelector<HTMLButtonElement>(
                        ".journey-duration button[aria-pressed=true]",
                      )
                      ?.focus(),
                  );
                }}
              >
                {advice.label}
              </button>
            )}
          </section>
        )}
        {plan &&
          total > 0 &&
          (advice === "assigned" ||
            advice === "legacy" ||
            (!data && nextTask?.state === "ACTIVE")) &&
          !inExam && (
            <section className="journey-next" aria-label="Daily mission">
              <div>
                <strong>Today’s mission · {studyDate(plan.studyDate)}</strong>
                <h3>
                  {plan.refreshPending && nextTask?.state !== "ACTIVE"
                    ? "Finding your next lesson…"
                    : (nextTask?.content.title ??
                      (finished ? "Today’s plan is complete" : "No more lessons in this session"))}
                </h3>
                {nextTask && (!plan.refreshPending || nextTask.state === "ACTIVE") && (
                  <p>
                    {skillLabel(nextTask.content.skillId)} · {nextTask.minutes} min ·{" "}
                    {lesson?.continuedFromYesterday && "Carried over from yesterday. "}
                    {nextTask.state === "ACTIVE" && "You have a saved attempt. "}
                    {lesson?.repeatedMistake &&
                    nextTask.content.reasonCode === "INDEPENDENT_TRANSFER_DUE"
                      ? "This pattern appeared in multiple independent attempts. Check it again without hints."
                      : (missionReasons[nextTask.content.reasonCode] ??
                        "Practise this skill in a new exercise.")}
                  </p>
                )}
                {mission && (
                  <div className="mission-progress">
                    {mission.plannedMinutes > 0 && (
                      <>
                        <progress
                          aria-label="Completed lesson minutes"
                          max={mission.plannedMinutes}
                          value={mission.completedMinutes}
                        />
                        <span>
                          {mission.completedMinutes} of {mission.plannedMinutes} planned min
                          complete
                        </span>
                      </>
                    )}
                    {mission.skippedTasks > 0 && <span>{mission.skippedTasks} skipped</span>}
                  </div>
                )}
              </div>
              {nextTask && (!plan.refreshPending || nextTask.state === "ACTIVE") && (
                <ActionPillButton disabled={busy} onClick={() => openTask(nextTask)}>
                  {nextTask.state === "ACTIVE" ? "Continue learning" : "Start next lesson"}
                </ActionPillButton>
              )}
            </section>
          )}
        {(data?.activity || milestones.length > 0) && (
          <section className="journey-activity" aria-label="Study streak and achievements">
            {data?.activity && <StudyWeek activity={data.activity} trend={data.trend} />}
            {milestones.length > 0 && (
              <details>
                <summary>
                  <Award size={17} aria-hidden /> {milestones.length} skill{" "}
                  {milestones.length === 1 ? "achievement" : "achievements"} · Latest ·{" "}
                  {milestones[0].label}
                </summary>
                <p>
                  Earned through independent checks. See My Progress for your current skill levels.
                </p>
                <ul className="journey-milestones">
                  {milestones.map((m) => (
                    <li key={m.skillId + m.comparisonKey + m.achievedAt}>
                      <strong>{m.label}</strong> ·{" "}
                      {m.comparisonKey
                        .split("|")
                        .slice(0, 2)
                        .map((v) => displayLabel(v))
                        .join(" · ")}{" "}
                      ·{" "}
                      <time dateTime={m.achievedAt}>
                        {new Date(m.achievedAt).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </time>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>
        )}
        <ol className="journey-road" aria-label="Journey milestones">
          {stages.map((stage, i) => {
            const phase = roadmap?.phases.find((item) => item.stage === phaseOrder[i]);
            return (
              <li key={stage.title} className={expanded === i ? "is-open" : ""}>
                <button
                  aria-current={i === current ? "step" : undefined}
                  className="journey-stage"
                  aria-expanded={expanded === i}
                  onClick={() => setSelected(expanded === i ? -1 : i)}
                >
                  <span className={stage.done ? "stage-marker done" : "stage-marker"}>
                    {stage.done ? <Check size={20} /> : i + 1}
                  </span>
                  <span>
                    <small>
                      Stage {i + 1}
                      {stage.done
                        ? " · Milestone reached"
                        : stage.done === undefined
                          ? " · Status unknown"
                          : ""}
                      {i === current && stage.done === false && !total
                        ? " · Today’s mission"
                        : i === current
                          ? " · Current stage"
                          : ""}
                    </small>
                    <strong>{stage.title}</strong>
                    {phase && (
                      <span className="journey-window">
                        {studyDate(phase.start)}
                        {phase.start !== phase.end ? " – " + studyDate(phase.end) : ""} ·{" "}
                        {phase.minutes} min total
                      </span>
                    )}
                  </span>
                  <ChevronDown aria-hidden size={19} />
                </button>
                {expanded === i && (
                  <div className="stage-body">
                    <p>
                      {stage.done
                        ? [
                            "Your first independent results are saved. Retakes keep this starting point.",
                            "You finished your first lesson. Keep practising with today’s plan.",
                            "You have a recorded skill result. Review it to choose what to practise.",
                            "You submitted a timed exam. Review your results in Exam Center.",
                          ][i]
                        : stage.goal}
                    </p>
                    {i === 0 && baseline && (
                      <div className="journey-baseline">
                        {baseline.map((row) => (
                          <div className="journey-step" key={row.skillId}>
                            <div>
                              <strong>{skillLabel(row.skillId)}</strong>
                              <p>
                                {new Date(row.submittedAt).toLocaleDateString()} ·{" "}
                                {row.questions - row.answered} skipped
                              </p>
                            </div>
                            <strong>
                              {row.correct} of {row.answered} correct
                            </strong>
                          </div>
                        ))}
                        {!baseline.length &&
                          diagnostic?.some((row) => row.state === "SUBMITTED") && (
                            <p>
                              No scored diagnostic yet. Refresh after grading. Assisted work and
                              transfer checks do not set your starting point.
                            </p>
                          )}
                        <small>
                          Only tested skills appear here. These results do not predict an IELTS
                          band.
                        </small>
                      </div>
                    )}
                    {i === 0 && data?.practiceSamples && (
                      <PracticeSamples samples={data.practiceSamples} />
                    )}
                    {i !== 1 ? (
                      <ActionPillButton
                        tone={advice && advice !== "legacy" ? "secondary" : "dark"}
                        onClick={stage.open}
                      >
                        {stage.action}
                      </ActionPillButton>
                    ) : (
                      <>
                        {roadmap?.focusSkill && (
                          <p className="journey-focus">
                            <strong>Practice focus · {skillLabel(roadmap.focusSkill)}</strong>
                            <br />
                            Based on your independent results and reviews due.
                          </p>
                        )}
                        {roadmap?.strategy === "MAINTAIN" && (
                          <p>
                            Your saved score meets your goal. This plan gives more time to
                            independent checks.
                          </p>
                        )}
                        {total > 0 && (
                          <details className="journey-lessons">
                            <summary>
                              {assigned > 0
                                ? `${completed} of ${assigned} lessons complete`
                                : "Skipped lessons"}{" "}
                              · {plan?.duration} minutes
                            </summary>
                            <ol>
                              {plan?.tasks.map((task) => (
                                <li
                                  key={task.id}
                                  className={
                                    "journey-step " + (task.id === nextTask?.id ? "is-next" : "")
                                  }
                                >
                                  <div>
                                    <strong>{task.content.title}</strong>
                                    <p>
                                      {displayLabel(task.state)} · {task.minutes} min
                                    </p>
                                    {task.content.evidenceIds.length > 0 && (
                                      <small>Based on your previous feedback</small>
                                    )}
                                  </div>
                                  {task.state !== "SKIPPED" && (
                                    <button
                                      disabled={
                                        busy ||
                                        ((restricted || plan?.refreshPending) &&
                                          task.state === "READY")
                                      }
                                      className="ui-button"
                                      onClick={() => openTask(task)}
                                    >
                                      {task.state === "COMPLETED"
                                        ? "View saved lesson"
                                        : "Open lesson"}
                                    </button>
                                  )}
                                </li>
                              ))}
                            </ol>
                          </details>
                        )}
                        <div
                          className="journey-duration"
                          role="group"
                          aria-label="Time for your next session"
                        >
                          <strong>{total ? "Session length" : "How much time do you have?"}</strong>
                          {(["5", "15", "30", "60"] as StudyDuration[]).map((d) => (
                            <button
                              key={d}
                              disabled={busy}
                              aria-pressed={selectedDuration === d}
                              onClick={() => {
                                setSelected(1);
                                setSelectedDuration(d);
                              }}
                            >
                              {d} min
                            </button>
                          ))}
                        </div>
                        {!plan && (
                          <p role="status">
                            {planError
                              ? "Refresh to check your saved plan."
                              : "Finding your saved plan…"}
                          </p>
                        )}
                        {blocked && (
                          <p>
                            No lessons fit this session yet. Try another duration or choose your own
                            exercise.
                          </p>
                        )}
                        <div className="journey-actions">
                          {blocked && (
                            <ActionPillButton onClick={() => navigate("learning-hub")}>
                              Choose an exercise
                            </ActionPillButton>
                          )}
                          <ActionPillButton
                            disabled={busy || !plan}
                            onClick={() => {
                              setSelected(1);
                              generate();
                            }}
                            tone={
                              blocked ||
                              nextTask ||
                              (advice && advice !== "legacy" && data?.nextAction?.kind !== "PLAN")
                                ? "secondary"
                                : "dark"
                            }
                          >
                            {busy
                              ? "Planning…"
                              : blocked
                                ? "Check again"
                                : total
                                  ? "Refresh plan"
                                  : "Create my plan"}
                          </ActionPillButton>
                          {!blocked && (
                            <button className="ui-button" onClick={() => navigate("learning-hub")}>
                              Browse practice
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        {data && exams && !inExam && advice === "legacy" && <StudyFocus data={data} />}
        {data?.relatedPatterns?.length && !inExam ? (
          <details className="journey-overview">
            <summary>Patterns across your independent checks</summary>
            {data.relatedPatterns.map((group) => (
              <p key={group.skillId}>
                <strong>{skillLabel(group.skillId)}</strong> · {attempts(group.attemptCount)} ·{" "}
                {group.skills.map(skillLabel).join(", ")}
              </p>
            ))}
            <a href="#mistake-dna" className="ui-button">
              Inspect your evidence
            </a>
          </details>
        ) : null}
        <section className="journey-overview" aria-label="Study overview">
          <div className="journey-actions">
            <button className="ui-button" onClick={() => navigate("my-progress")}>
              Explore your progress
            </button>
            <button className="ui-button" onClick={() => navigate("mistake-dna")}>
              Review recorded mistakes
            </button>
          </div>
          <details>
            <summary>Learning record</summary>
            <p>
              {data
                ? `${data.completedTaskCount} tasks completed · ${measured?.length} skills tracked`
                : recordMessage}
            </p>
            {measured?.map((s) => (
              <details key={s.id}>
                <summary>
                  {s.label} <StatusBadge state={s.state} />
                </summary>
                {s.measurements.map((m) => (
                  <p key={m.comparisonKey}>
                    {m.evidenceCount} independent tasks ·{" "}
                    {m.accuracy === null
                      ? "Unassessed"
                      : Math.round(m.accuracy * 100) + "% accuracy"}
                  </p>
                ))}
              </details>
            ))}
            {data?.mistakes.slice(0, 5).map((m) => (
              <div key={m.id}>
                <strong>{patternLabel(m.patternKey)}</strong> <StatusBadge state={m.state} /> ·{" "}
                {attempts(m.attemptCount)}
                {m.provisionalOccurrences ? " · Needs review" : ""}
                {m.independentAttemptCount >= 2 && m.state !== "RESOLVED" && (
                  <GrammarLink skill={m.skillId} />
                )}
              </div>
            ))}
            {data && (
              <p>
                <StatusBadge state={data.projection.status} />{" "}
                {data.projection.asOf && new Date(data.projection.asOf).toLocaleString()}
              </p>
            )}
            <p>
              The exam stage uses recent exam history. These milestones track practice. Only an
              IELTS test can confirm your official band.
            </p>
            {plan?.updatedAt && <p>Plan updated {new Date(plan.updatedAt).toLocaleString()}</p>}
          </details>
        </section>
      </div>
    </AppShell>
  );
}
function useHistory(path: string, refresh: number) {
  const [rows, setRows] = useState<{ state: string }[]>();
  useEffect(() => {
    const c = new AbortController();
    setRows(undefined);
    api<{ state: string }[]>(path, { signal: c.signal })
      .then((result) => {
        if (!c.signal.aborted) setRows(result);
      })
      .catch(() => {
        if (!c.signal.aborted) setRows(undefined);
      });
    return () => c.abort();
  }, [path, refresh]);
  return rows;
}
