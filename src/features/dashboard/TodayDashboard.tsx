import { HomeSkills, HomeReview } from "./HomeSkills";
import { Mascot } from "../../components/common/Mascot";
import { CheckCircle2, Disc, Circle } from "lucide-react";
import { tr } from "../../i18n";
import { recommendation } from "../../services/nextAction";
import { Award, Check, ChevronDown, RefreshCw } from "lucide-react";
import { api } from "../../services/api";
import { GrammarLink } from "../knowledge/Grammar";
import { attempts, patternLabel, skillLabel } from "../mistakes/labels";
import { ActionPillButton } from "../../components/common/ActionPillButton";
import { displayLabel, StatusBadge } from "../../components/common/StatusBadge";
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
  rememberAssignment,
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
            <strong>
              {recentDates.length} {tr("of 7 days studied")}
            </strong>
            {activity.previousStudyDays != null && (
              <small>
                {" "}
                · {activity.previousStudyDays} {tr("in the previous 7 days")}
              </small>
            )}
          </p>
        )}
        <ol aria-label={tr("Last seven study days")}>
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
          {tr("Best streak ·")} {bestDays} {bestDays === 1 ? tr("day") : tr("days")} · {studyDays}{" "}
          {tr("total study")} {studyDays === 1 ? tr("day") : tr("days")}
        </small>
      )}
    </div>
  );
}
function PracticeSamples({ samples }: { samples: NonNullable<Dashboard["practiceSamples"]> }) {
  const { navigate } = useAppStore();
  return (
    <details className="journey-samples">
      <summary>{tr("Practice in all four skills")}</summary>
      <p>
        {tr(
          "First independent exercises only. Writing and Speaking offer feedback without an entry score.",
        )}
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
  const {
    profile,
    navigate,
    selectedDuration,
    setSelectedDuration,
    vietnamese: vi,
  } = useAppStore();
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
    if (!plan?.id) return;
    rememberAssignment(subject, plan, task);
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
  const [detailsOpen, setDetailsOpen] = useState(false);
  function openPlan() {
    setDetailsOpen(true);
    requestAnimationFrame(() => document.getElementById("journey-stages")?.focus());
  }
  const blocked = plan?.availability === "NO_ELIGIBLE_REVIEWED_CONTENT";
  const emptySession =
    blocked &&
    !total &&
    data?.nextAction?.kind === "PLAN" &&
    typeof advice === "object" &&
    !!advice;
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
          <h1 aria-label={vi ? "Hành trình" : "Learning Journey"}>
            {vi ? "Chào" : "Hi"} {profile.name.split(" ").slice(-2).join(" ")}
          </h1>

          <button onClick={() => navigate("settings")} className="text-[14px] font-medium">
            {vi ? "Mục tiêu" : "Target"}{" "}
            <span className="text-[#5b7cf0]">{profile.targetBand.replace("Band ", "")}</span>
          </button>
        </header>
        {recordError && <p role="alert">{recordError}</p>}
        {planError && <p role="alert">{planError}</p>}
        {(updateNote || plan?.refreshPending) && (
          <p role="status">{updateNote || "Updating upcoming lessons. Your work is saved."}</p>
        )}
        {exams && !inExam && <DailyNote subject={subject} />}
        <div className="study-today">
          <div className="study-mission">
            <div className="mission-body">
              <div className="mission-empty">
                <strong>{vi ? "Hôm nay" : "Your next step"}</strong>
                <h3>{vi ? "Chọn bước tiếp theo" : "Choose your next lesson"}</h3>
                <button className="halden-btn lg" onClick={openPlan}>
                  {vi ? "Xem lộ trình" : "View study plan"} <span className="halden-btn-dot" />
                </button>
              </div>
              {exams && !inExam && advice === "refresh" && (
                <section className="journey-next" role="status">
                  <div>
                    <strong>{tr("Check your latest progress")}</strong>
                    <h3>{tr("Your learning record is updating")}</h3>
                    <p>{tr("Refresh before choosing your next lesson.")}</p>
                  </div>
                  <button className="ui-button" onClick={() => setRefresh((n) => n + 1)}>
                    {tr("Reload journey")}
                  </button>
                </section>
              )}
              {inExam && (
                <section className="journey-next">
                  <h3>{vi ? "Bạn đang làm bài thi" : "Exam in progress"}</h3>
                  <ActionPillButton onClick={() => navigate("exam-center")}>
                    {vi ? "Tiếp tục thi" : tr("Resume exam")}
                  </ActionPillButton>
                </section>
              )}
              {exams && !inExam && emptySession && (
                <section className="journey-next" aria-label={tr("Daily mission")}>
                  <div>
                    <strong>{vi ? "Tự luyện" : "Free practice"}</strong>
                    <h3>{vi ? "Tạo thẻ từ vựng" : "Make a vocabulary card"}</h3>
                    <p>
                      {vi
                        ? "Chưa có bài phù hợp. Chọn một từ và viết câu ví dụ."
                        : "No lesson fits this session yet. Save a word and write an example."}
                    </p>
                  </div>
                  <ActionPillButton href="#knowledge-hub?study=words">
                    {vi ? "Mở từ vựng" : "Open vocabulary"}
                  </ActionPillButton>
                </section>
              )}
              {exams && !inExam && !emptySession && advice && typeof advice === "object" && (
                <section className="journey-next" aria-label={tr("Daily mission")}>
                  <div>
                    <strong>
                      {vi
                        ? "Hôm nay"
                        : finished
                          ? "Plan complete · Optional practice"
                          : "Your next step"}
                    </strong>
                    <h3>
                      {vi
                        ? (
                            {
                              DIAGNOSTIC: "Kiểm tra đầu vào",
                              REVIEW_WORDS: "Ôn từ vựng",
                              GRAMMAR: "Luyện ngữ pháp",
                              STUDIO: "Luyện kỹ năng",
                              PLAN: "Buổi học " + selectedDuration + " phút",
                            } as Record<string, string>
                          )[data?.nextAction?.kind ?? ""]
                        : advice.title}
                    </h3>
                    {vi ? (
                      data?.nextAction?.kind === "DIAGNOSTIC" && (
                        <p>Tự làm bài để biết nên luyện gì tiếp theo.</p>
                      )
                    ) : (
                      <p>{advice.body}</p>
                    )}
                    {blocked && (
                      <p>
                        {vi ? "Chưa có bài phù hợp." : "No reviewed lesson fits this session yet."}
                      </p>
                    )}
                  </div>
                  {advice.href ? (
                    <a className="ui-button" href={advice.href}>
                      {vi ? "Bắt đầu" : advice.label}
                    </a>
                  ) : (
                    <ActionPillButton
                      disabled={busy}
                      onClick={() => {
                        setSelected(1);
                        generate();
                      }}
                    >
                      {vi ? "Tạo buổi học" : "Plan " + selectedDuration + " min"}
                    </ActionPillButton>
                  )}
                </section>
              )}
              {plan &&
                total > 0 &&
                (advice === "assigned" ||
                  advice === "legacy" ||
                  (!data && nextTask?.state === "ACTIVE")) &&
                !inExam && (
                  <section className="journey-next" aria-label={tr("Daily mission")}>
                    <div>
                      <strong>
                        {vi ? "Hôm nay" : "Today’s mission"} · {studyDate(plan.studyDate)}
                      </strong>
                      <h3>
                        {plan.refreshPending && nextTask?.state !== "ACTIVE"
                          ? "Finding your next lesson…"
                          : (nextTask?.content.title ??
                            (finished
                              ? "Today’s plan is complete"
                              : "No more lessons in this session"))}
                      </h3>
                      {nextTask && (!plan.refreshPending || nextTask.state === "ACTIVE") && (
                        <p>
                          {skillLabel(nextTask.content.skillId)} · {nextTask.minutes}{" "}
                          {vi ? (
                            <>
                              phút{nextTask.state === "ACTIVE" && " · Đã lưu bài làm"}
                              {lesson?.repeatedMistake && " · Ôn lại lỗi thường gặp"}
                            </>
                          ) : (
                            <>
                              {tr("min ·")}{" "}
                              {lesson?.continuedFromYesterday && "Carried over from yesterday. "}
                              {nextTask.state === "ACTIVE" && "You have a saved attempt. "}
                              {lesson?.repeatedMistake &&
                              nextTask.content.reasonCode === "INDEPENDENT_TRANSFER_DUE"
                                ? "This pattern appeared in multiple independent attempts. Check it again without hints."
                                : (missionReasons[nextTask.content.reasonCode] ??
                                  "Practise this skill in a new exercise.")}
                            </>
                          )}
                        </p>
                      )}
                      {mission && (
                        <div className="mission-progress">
                          {mission.plannedMinutes > 0 && (
                            <>
                              <progress
                                aria-label={tr("Completed lesson minutes")}
                                max={mission.plannedMinutes}
                                value={mission.completedMinutes}
                              />
                              <span>
                                {vi
                                  ? `Đã học ${mission.completedMinutes}/${mission.plannedMinutes} phút`
                                  : `${mission.completedMinutes} of ${mission.plannedMinutes} planned min complete`}
                              </span>
                            </>
                          )}
                          {mission.skippedTasks > 0 && (
                            <span>
                              {mission.skippedTasks} {tr("skipped")}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    {nextTask && (!plan.refreshPending || nextTask.state === "ACTIVE") && (
                      <ActionPillButton disabled={busy} onClick={() => openTask(nextTask)}>
                        {nextTask.state === "ACTIVE"
                          ? vi
                            ? "Học tiếp"
                            : "Continue learning"
                          : vi
                            ? "Bắt đầu"
                            : "Start next lesson"}
                      </ActionPillButton>
                    )}
                  </section>
                )}
            </div>
            <Mascot
              variant="card"
              autoCycle
              ariaLabel="BandUp AI mascot"
              className="home-model h-[205px] w-[205px] sm:h-[220px] sm:w-[220px]"
            />
          </div>
          <section className="journey-summary">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2>{vi ? "Hành trình" : "Journey"}</h2>
              <button
                className="flex items-center gap-1 text-[13px] text-primary cursor-pointer min-h-10"
                aria-controls="journey-details"
                aria-expanded={detailsOpen}
                onClick={() => setDetailsOpen(!detailsOpen)}
              >
                {detailsOpen ? (vi ? "Thu gọn" : "Hide details") : vi ? "Chi tiết" : "View details"}
                <ChevronDown size={15} className={detailsOpen ? "rotate-180" : ""} aria-hidden />
              </button>
            </div>
            <ol className="mt-6 space-y-4">
              {stages.map((stage, index) => (
                <li key={stage.title} className="flex items-center gap-3.5">
                  {stage.done ? (
                    <CheckCircle2 size={18} color="#0d9488" />
                  ) : current === index ? (
                    <Disc size={18} color="#5b7cf0" />
                  ) : (
                    <Circle size={18} color="#0b1d3a40" />
                  )}
                  <span className={current === index ? "text-[#5b7cf0]" : "text-[#52627c]"}>
                    {vi
                      ? ["Kiểm tra đầu vào", "Xây nền tảng", "Kiểm tra kỹ năng", "Thi thử"][index]
                      : stage.title}
                  </span>
                </li>
              ))}
            </ol>
            <button
              onClick={() => navigate("my-progress")}
              className="mt-7 flex w-full cursor-pointer items-center justify-between rounded-full bg-[#eef4fb] px-4 py-2.5 text-[13.5px] font-medium"
            >
              {vi ? "Tiến độ" : "Progress"}
              <span aria-hidden>↗</span>
            </button>
          </section>
        </div>
        {!detailsOpen && !inExam && (
          <>
            <HomeSkills lang={vi ? "vi" : "en"} />
            <HomeReview
              lang={vi ? "vi" : "en"}
              mistakes={data?.mistakes.length}
              due={data?.nextAction?.kind === "REVIEW_WORDS" ? data.nextAction.dueCount : undefined}
            />
          </>
        )}
        <div
          id="journey-details"
          hidden={!detailsOpen}
          className={detailsOpen ? "grid grid-cols-1 gap-6" : undefined}
        >
          <section className="journey-hero" aria-label={tr("Study goal")}>
            <div>
              <span>
                {profile.examTrack} IELTS · {vi ? "Mục tiêu" : "Your goal"}
              </span>
              <h2>
                {vi ? "Chinh phục Band" : "Road to Band"}{" "}
                {roadmap?.targetBand.toFixed(1) ?? profile.targetBand.replace("Band ", "")}
              </h2>
              {roadmap && (
                <p>{vi ? roadmap.dailyMinutes + " phút mỗi ngày" : scheduleLabel(roadmap)}</p>
              )}
              {knownStages && (
                <div className="journey-track">
                  <div aria-hidden="true">
                    {stages.map((stage) => (
                      <i key={stage.title} className={stage.done ? "reached" : ""} />
                    ))}
                  </div>
                  <small>
                    {reached} {tr("of 4 milestones reached")}
                  </small>
                </div>
              )}
              {stages.every((s) => s.done) && (
                <p>{tr("All four milestones reached. Keep practising and review your results.")}</p>
              )}
              {roadmap && (
                <button className="ui-button journey-edit" onClick={() => navigate("settings")}>
                  {vi ? "Sửa mục tiêu" : "Edit study goal"}
                </button>
              )}
            </div>
            <button
              className="ui-button"
              disabled={busy}
              aria-label={tr("Refresh saved data")}
              onClick={() => setRefresh((n) => n + 1)}
            >
              <RefreshCw size={15} />
              {vi ? "Tải lại" : tr("Refresh")}
            </button>
          </section>
          {(data?.activity || milestones.length > 0) && (
            <section className="journey-activity" aria-label={tr("Study streak and achievements")}>
              {data?.activity && <StudyWeek activity={data.activity} trend={data.trend} />}
              {milestones.length > 0 && (
                <details>
                  <summary>
                    <Award size={17} aria-hidden /> {milestones.length} {tr("skill")}{" "}
                    {milestones.length === 1 ? "achievement" : "achievements"} {tr("· Latest ·")}{" "}
                    {milestones[0].label}
                  </summary>
                  <p>
                    {tr(
                      "Earned through independent checks. See My Progress for your current skill levels.",
                    )}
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
          <ol
            id="journey-stages"
            tabIndex={-1}
            className="journey-road"
            aria-label={tr("Journey milestones")}
          >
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
                        {vi ? "Giai đoạn" : "Stage"} {i + 1}
                        {stage.done
                          ? tr(" · Milestone reached")
                          : stage.done === undefined
                            ? tr(" · Status unknown")
                            : ""}
                        {i === current && stage.done === false && !total
                          ? tr(" · Today’s mission")
                          : i === current
                            ? tr(" · Current stage")
                            : ""}
                      </small>
                      <strong>
                        {vi
                          ? ["Kiểm tra đầu vào", "Xây nền tảng", "Kiểm tra kỹ năng", "Thi thử"][i]
                          : stage.title}
                      </strong>
                      {phase && (
                        <span className="journey-window">
                          {studyDate(phase.start)}
                          {phase.start !== phase.end ? " – " + studyDate(phase.end) : ""} ·{" "}
                          {phase.minutes} {tr("min total")}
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
                                  {row.questions - row.answered} {tr("skipped")}
                                </p>
                              </div>
                              <strong>
                                {row.correct} of {row.answered} {tr("correct")}
                              </strong>
                            </div>
                          ))}
                          {!baseline.length &&
                            diagnostic?.some((row) => row.state === "SUBMITTED") && (
                              <p>
                                {tr(
                                  "No scored diagnostic yet. Refresh after grading. Assisted work and transfer checks do not set your starting point.",
                                )}
                              </p>
                            )}
                          <small>
                            {tr(
                              "Only tested skills appear here. These results do not predict an IELTS band.",
                            )}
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
                          {stage.action && tr(stage.action)}
                        </ActionPillButton>
                      ) : (
                        <>
                          {roadmap?.focusSkill && (
                            <p className="journey-focus">
                              <strong>
                                {tr("Practice focus ·")} {skillLabel(roadmap.focusSkill)}
                              </strong>
                              <br />
                              {tr("Based on your independent results and reviews due.")}
                            </p>
                          )}
                          {roadmap?.strategy === "MAINTAIN" && (
                            <p>
                              {tr(
                                "Your saved score meets your goal. This plan gives more time to independent checks.",
                              )}
                            </p>
                          )}
                          {total > 0 && (
                            <details className="journey-lessons">
                              <summary>
                                {assigned > 0
                                  ? `${completed} of ${assigned} lessons complete`
                                  : "Skipped lessons"}{" "}
                                · {plan?.duration} {tr("minutes")}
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
                                        {displayLabel(task.state)} · {task.minutes} {tr("min")}
                                      </p>
                                      {task.content.evidenceIds.length > 0 && (
                                        <small>{tr("Based on your previous feedback")}</small>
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
                            aria-label={tr("Time for your next session")}
                          >
                            <strong>
                              {total ? "Session length" : "How much time do you have?"}
                            </strong>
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
                                {d} {tr("min")}
                              </button>
                            ))}
                          </div>
                          {!plan && (
                            <p role="status">
                              {planError
                                ? tr("Refresh to check your saved plan.")
                                : tr("Finding your saved plan…")}
                            </p>
                          )}
                          {blocked && (
                            <p>
                              {tr(
                                "No lessons fit this session yet. Try another duration or choose your own exercise.",
                              )}
                            </p>
                          )}
                          <div className="journey-actions">
                            {blocked && (
                              <ActionPillButton onClick={() => navigate("learning-hub")}>
                                {tr("Choose an exercise")}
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
                                ? tr("Planning…")
                                : blocked
                                  ? tr("Check again")
                                  : total
                                    ? tr("Refresh plan")
                                    : tr("Create my plan")}
                            </ActionPillButton>
                            {!blocked && (
                              <button
                                className="ui-button"
                                onClick={() => navigate("learning-hub")}
                              >
                                {tr("Browse practice")}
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
              <summary>{tr("Patterns across your independent checks")}</summary>
              {data.relatedPatterns.map((group) => (
                <p key={group.skillId}>
                  <strong>{skillLabel(group.skillId)}</strong> · {attempts(group.attemptCount)} ·{" "}
                  {group.skills.map(skillLabel).join(", ")}
                </p>
              ))}
              <a href="#mistake-dna" className="ui-button">
                {tr("Inspect your evidence")}
              </a>
            </details>
          ) : null}
          <section className="journey-overview" aria-label={tr("Study overview")}>
            <details>
              <summary>{tr("Learning record")}</summary>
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
                      {m.evidenceCount} {tr("independent tasks ·")}{" "}
                      {m.accuracy === null
                        ? tr("Unassessed")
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
                {tr(
                  "The exam stage uses recent exam history. These milestones track practice. Only an IELTS test can confirm your official band.",
                )}
              </p>
              {plan?.updatedAt && (
                <p>
                  {tr("Plan updated")} {new Date(plan.updatedAt).toLocaleString()}
                </p>
              )}
            </details>
          </section>
          <button
            type="button"
            className="ui-button justify-self-center"
            onClick={() => {
              setDetailsOpen(false);
              document
                .querySelector<HTMLButtonElement>('[aria-controls="journey-details"]')
                ?.focus();
            }}
          >
            {vi ? "Thu gọn hành trình" : "Close journey details"}
          </button>
        </div>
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
