import { useState } from "react";
import { AppShell } from "../../components/layout/AppShell";
import { DEFAULT_CRITERIA_DETAILS, DEFAULT_ESSAY_V2 } from "../../data/mockCurriculum";
import { useAppStore } from "../../store/useAppStore";
import { AppRoute } from "../../types/bandup";

interface ExamOption {
  id: string;
  title: string;
  meta: string;
  label: string;
  targetRoute: AppRoute;
}

const EXAM_OPTIONS: ExamOption[] = [
  {
    id: "full",
    title: "Full Mock",
    meta: "2h 45m · All 4",
    label: "Full IELTS Mock (2h 45m)",
    targetRoute: "writing-studio",
  },
  {
    id: "listening",
    title: "Listening",
    meta: "30m · 40 items",
    label: "Listening Mock (30m)",
    targetRoute: "listening-studio",
  },
  {
    id: "reading",
    title: "Reading",
    meta: "60m · 3 passages",
    label: "Reading Mock (60m)",
    targetRoute: "reading-studio",
  },
  {
    id: "writing",
    title: "Writing",
    meta: "60m · Task 1 + 2",
    label: "Writing Mock (60m)",
    targetRoute: "writing-studio",
  },
  {
    id: "speaking",
    title: "Speaking",
    meta: "14m · Parts 1–3",
    label: "Speaking Mock (14m)",
    targetRoute: "speaking-studio",
  },
];

const MOCK_HISTORY = [
  {
    id: "mock-4",
    title: "Academic Mock #4",
    band: "Est. Band 6.5",
    badgeCls: "bg-primary-container text-on-primary-container",
    breakdown: "Nov 20, 2026 · L: 7.0 · R: 7.0 · W: 6.0 · S: 6.5",
    summary:
      "Strong Listening and Reading comprehension (7.0). Task 2 paragraph transitions and subject-verb agreement are the main opportunities to lift Writing from 6.0 to 7.0.",
    bandNum: "6.5",
  },
  {
    id: "block-3",
    title: "Writing Timed Block #3",
    band: "Est. Band 6.0",
    badgeCls: "bg-warning-container text-on-warning-container",
    breakdown: "Nov 14, 2026 · Task 1: 6.5 · Task 2: 6.0",
    summary:
      "Clear overview in Task 1 data comparison; Task 2 ran short on proofreading time, leaving two plural agreement slips and repetitive sentence-initial linkers.",
    bandNum: "6.0",
  },
];

export function ExamCenterView() {
  const {
    profile,
    navigate,
    coachOpen,
    setCoachOpen,
    setAssessment,
    setListeningStartMode,
  } = useAppStore();

  const [selectedExamId, setSelectedExamId] = useState<string>("full");

  const selectedExam =
    EXAM_OPTIONS.find((e) => e.id === selectedExamId) ?? EXAM_OPTIONS[0];

  const handleOpenPractice = () => {
    if (selectedExam.targetRoute === "listening-studio") {
      setListeningStartMode("quiz");
    }
    if (selectedExam.id !== "full") navigate(selectedExam.targetRoute);
  };

  const handleViewAnalysis = (item: (typeof MOCK_HISTORY)[number]) => {
    setAssessment({
      title: item.title,
      estimatedBand: item.bandNum,
      summary: item.summary,
      criteria: DEFAULT_CRITERIA_DETAILS,
      essayText: DEFAULT_ESSAY_V2,
    });
    navigate("assessment");
  };

  return (
    <AppShell
      coachContext="Exam Center"
      coachInsightTitle="Mock strategy"
      coachInsightBody="Timed mocks are not available yet. Use individual practice studios to prepare; practice is not a full IELTS examination."
      coachPlaceholder="e.g., Am I ready for 7.5?"
      coachInputLabel="Ask about exam readiness"
      coachQuickActions={[
        {
          label: "Review post-exam breakdown",
          icon: "analytics",
          onClick: () => navigate("assessment"),
        },
        {
          label: "Check Skill Tree band gaps",
          icon: "account_tree",
          onClick: () => navigate("my-progress"),
        },
      ]}
    >
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <div className="flex flex-wrap items-center gap-sm">
            <span className="inline-flex items-center px-md py-xs rounded-full bg-primary-container text-on-primary-container font-label text-label-sm tabular-nums">
              Estimated Readiness: {profile.estimatedBand} /{" "}
              {profile.targetBand.replace("Band ", "")}
            </span>
            <span className="font-label text-label-sm text-on-surface-secondary tabular-nums">
              {profile.daysUntilExam} days to IELTS {profile.examTrack}
            </span>
          </div>
          <h1 className="font-headline text-headline-lg text-on-surface text-balance">
            Exam Center
          </h1>
          <p className="font-body text-body-md text-on-surface-secondary text-pretty max-w-prose">
            Prepare with individual practice studios. Full timed examinations are coming soon.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCoachOpen(!coachOpen)}
          aria-expanded={coachOpen}
          className="hidden lg:inline-flex items-center gap-sm px-lg py-sm rounded bg-ai-container text-on-ai-container font-label text-label-lg hover:opacity-90 shrink-0 whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            auto_awesome
          </span>
          <span>AI Coach</span>
        </button>
      </section>

      {/* Skill Selection & Timed Mock Launcher */}
      <section className="bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col gap-lg">
        <div className="flex flex-col gap-xs">
          <h2 className="font-title text-title-lg text-on-surface">
            Timed Examinations · Coming Soon
          </h2>
          <p className="font-body text-body-sm text-on-surface-secondary">
            Preview the planned formats. Timed exam sessions are not available yet.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-md">
          {EXAM_OPTIONS.map((opt) => {
            const active = opt.id === selectedExamId;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelectedExamId(opt.id)}
                aria-pressed={active}
                className={`text-left p-md rounded-md flex flex-col gap-xs transition-colors duration-150 ${
                  active
                    ? "border-2 border-primary bg-primary-container"
                    : "border border-border bg-surface hover:border-primary"
                }`}
              >
                <span
                  className={`font-title text-title-md ${
                    active ? "text-on-primary-container" : "text-on-surface"
                  }`}
                >
                  {opt.title}
                </span>
                <span
                  className={`font-label text-label-sm tabular-nums ${
                    active ? "text-on-primary-container" : "text-on-surface-secondary"
                  }`}
                >
                  {opt.meta}
                </span>
              </button>
            );
          })}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-md pt-md border-t border-border">
          <span className="font-body text-body-md text-on-surface">
            Selected: {selectedExam.label}
          </span>
          <button
            type="button"
            disabled
            aria-describedby="mock-unavailable"
            className="inline-flex items-center gap-sm px-xl py-md rounded bg-primary text-on-primary font-label text-label-lg disabled:opacity-50 shrink-0 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              play_arrow
            </span>
            <span>Timed Mock Unavailable</span>
          </button>
        </footer>
        <p id="mock-unavailable" className="text-body-sm text-on-surface-secondary">
          These exam formats are not implemented yet. Practice studios have their own exercises and timers; they do not simulate the selected examination.
        </p>
        {selectedExam.id !== "full" ? (
          <button type="button" onClick={handleOpenPractice}
            className="self-start px-lg py-sm rounded border border-border text-primary font-label text-label-md">
            Open {selectedExam.title} Practice Instead
          </button>
        ) : null}
      </section>

      {/* Practice History & Post-Exam Analysis */}
      <section className="flex flex-col gap-md">
        <h2 className="font-title text-title-lg text-on-surface">
          Sample Practice History &amp; Analysis
        </h2>

        <div className="flex flex-col gap-md">
          {MOCK_HISTORY.map((item) => (
            <article
              key={item.id}
              className="bg-surface border border-border rounded-lg p-lg shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-md"
            >
              <div className="flex flex-col gap-xs">
                <div className="flex flex-wrap items-center gap-sm">
                  <span className="font-title text-title-md text-on-surface">
                    {item.title}
                  </span>
                  <span
                    className={`px-sm py-xs rounded-full font-label text-label-sm tabular-nums ${item.badgeCls}`}
                  >
                    {item.band}
                  </span>
                </div>
                <span className="font-body text-body-sm text-on-surface-secondary tabular-nums">
                  {item.breakdown}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleViewAnalysis(item)}
                className="px-lg py-sm rounded bg-surface border border-border text-on-surface font-label text-label-md hover:bg-surface-subtle shrink-0 whitespace-nowrap"
              >
                View Analysis
              </button>
            </article>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
