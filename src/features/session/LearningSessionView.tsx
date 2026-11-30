import { sessionSignal } from "../../services/api";
import { useState } from "react";
import { useAppStore } from "../../store/useAppStore";

interface SessionStep {
  stepNum: number;
  badge: string;
  criterion: string;
  prompt: string;
  original: string;
  highlightPhrase: string;
  hint: string;
  goal: string;
  defaultRevision: string;
  defaultFeedback: {
    passed: boolean;
    title: string;
    feedback: string;
  } | null;
}

const SESSION_STEPS: SessionStep[] = [
  {
    stepNum: 1,
    badge: "Pattern Recognition",
    criterion: "Grammar · Agreement",
    prompt: "Fix the subject-verb agreement slip in this sentence",
    original:
      "Public transport systems requires substantial initial investment, yet they move far more commuters per square meter.",
    highlightPhrase: "Public transport systems requires",
    hint: "Identify the head noun ('systems' is plural), then match the present simple verb without '-s'.",
    goal: "Correct the plural subject-verb agreement error while keeping academic register.",
    defaultRevision:
      "Public transport systems require substantial initial investment, yet they move far more commuters per square meter.",
    defaultFeedback: null,
  },
  {
    stepNum: 2,
    badge: "Guided Self-Correction",
    criterion: "Coherence & Cohesion",
    prompt: 'Rewrite this transition without using "On the other hand"',
    original:
      "On the other hand, rural communities without dense transit corridors still rely on well-maintained roads.",
    highlightPhrase: "On the other hand,",
    hint: 'Try opening with "Admittedly," or linking the previous idea with a subordinate "While..." clause.',
    goal: 'Replace the mechanical linker "On the other hand" with a natural Band 7.5+ concession transition.',
    defaultRevision:
      "Admittedly, rural communities without dense transit corridors still rely on well-maintained roads.",
    defaultFeedback: {
      passed: true,
      title: "Natural concession achieved",
      feedback:
        '"Admittedly" signals a nuanced counterpoint without sounding mechanical. Ready for Activity 3.',
    },
  },
  {
    stepNum: 3,
    badge: "Clause Synthesis",
    criterion: "Coherence & Cohesion",
    prompt: "Combine these two ideas using a subordinate 'While' concession clause",
    original:
      "Dense cities benefit from metro rail. Outer suburbs still require feeder bus routes.",
    highlightPhrase: "Dense cities benefit from metro rail.",
    hint: 'Start with "While dense cities benefit from metro rail," and follow directly with the outer-suburbs clause.',
    goal: "Combine both sentences into one natural complex concession sentence.",
    defaultRevision:
      "While dense cities benefit from metro rail, outer suburbs still require reliable feeder bus routes.",
    defaultFeedback: null,
  },
  {
    stepNum: 4,
    badge: "Academic Register Upgrade",
    criterion: "Lexical Resource",
    prompt: "Upgrade the informal verb phrase to an academic Band 7.5+ collocation",
    original:
      "Expanding affordable rail networks can make traffic smaller in growing suburbs.",
    highlightPhrase: "make traffic smaller",
    hint: 'Use a precise academic verb like "alleviate" or "mitigate" paired with "traffic congestion".',
    goal: 'Replace "make traffic smaller" with a formal IELTS Task 2 collocation.',
    defaultRevision:
      "Expanding affordable rail networks can alleviate traffic congestion in growing suburbs.",
    defaultFeedback: null,
  },
];

export function LearningSessionView() {
  const { navigate, selectedDuration, assessment, setAssessment } = useAppStore();

  const [stepIdx, setStepIdx] = useState(1); // Start on Activity 2 (matches Stitch 14 exemplar) with full navigation 1..4
  const [showHint, setShowHint] = useState(false);
  const [revisions, setRevisions] = useState<Record<number, string>>({
    0: SESSION_STEPS[0].defaultRevision,
    1: SESSION_STEPS[1].defaultRevision,
    2: SESSION_STEPS[2].defaultRevision,
    3: SESSION_STEPS[3].defaultRevision,
  });
  const [feedbackByStep, setFeedbackByStep] = useState<
    Record<number, { passed: boolean; title: string; feedback: string } | null>
  >({
    1: SESSION_STEPS[1].defaultFeedback,
  });
  const [checking, setChecking] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const step = SESSION_STEPS[stepIdx];
  const currentRevision = revisions[stepIdx] ?? "";
  const currentFeedback = feedbackByStep[stepIdx] ?? null;

  const renderOriginalWithHighlight = (text: string, phrase: string) => {
    const idx = text.indexOf(phrase);
    if (idx === -1) return <>"{text}"</>;
    return (
      <>
        "{text.slice(0, idx)}
        <span className="underline decoration-warning decoration-2">{phrase}</span>
        {text.slice(idx + phrase.length)}"
      </>
    );
  };

  const handleCheckRevision = async () => {
    if (!currentRevision.trim() || checking) return;
    setChecking(true);
    setApiError(null);
    try {
      const res = await fetch("/api/ai/revision-check", {
        signal: sessionSignal(),
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          original: step.original,
          revision: currentRevision,
          goal: step.goal,
        }),
      });
      const data = (await res.json()) as {
        passed?: boolean;
        title?: string;
        feedback?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || "Unable to check revision right now.");
      }
      setFeedbackByStep((prev) => ({
        ...prev,
        [stepIdx]: {
          passed: Boolean(data.passed),
          title: data.title || "Revision reviewed",
          feedback: data.feedback || "",
        },
      }));
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : "Revision check failed. Verify your Gemini API key and try again."
      );
    } finally {
      setChecking(false);
    }
  };

  const handleContinue = () => {
    setApiError(null);
    setShowHint(false);
    if (stepIdx < SESSION_STEPS.length - 1) {
      setStepIdx((prev) => prev + 1);
    } else {
      setAssessment({
        ...assessment,
        title: "Concession Clauses & Paragraph Flow · Session Review",
      });
      navigate("assessment");
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface">
      {/* Distraction-Free Guided Session Header */}
      <header className="sticky top-0 z-20 bg-surface border-b border-border px-lg md:px-2xl py-md flex items-center justify-between gap-md">
        <div className="flex items-center gap-md min-w-0">
          <button
            type="button"
            onClick={() => navigate("today")}
            aria-label="Exit learning session"
            className="inline-flex items-center justify-center w-9 h-9 rounded bg-surface border border-border text-on-surface-secondary hover:bg-surface-subtle hover:text-on-surface shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
          <div className="flex flex-col min-w-0">
            <span className="font-headline text-title-md text-on-surface truncate">
              Concession Clauses &amp; Paragraph Flow
            </span>
            <span className="font-label text-label-sm text-on-surface-secondary tabular-nums">
              Activity {step.stepNum} of {SESSION_STEPS.length} · {selectedDuration}-min session
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowHint((prev) => !prev)}
          aria-expanded={showHint}
          className="inline-flex items-center gap-xs px-md py-sm rounded bg-ai-container text-on-ai-container font-label text-label-md hover:opacity-90 shrink-0 whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            lightbulb
          </span>
          <span>Hint</span>
        </button>
      </header>

      {/* Main Centered Single-Activity Workspace */}
      <main className="flex-1 w-full max-w-3xl mx-auto p-lg md:p-2xl flex flex-col justify-center gap-xl">
        {/* Segmented Session Progress */}
        <div className="grid grid-cols-4 gap-sm" aria-label="Session progress">
          {SESSION_STEPS.map((s, idx) => (
            <button
              key={s.stepNum}
              type="button"
              onClick={() => {
                setStepIdx(idx);
                setApiError(null);
              }}
              aria-label={`Go to Activity ${s.stepNum}`}
              className={`h-2 rounded-full transition-colors duration-150 ${
                idx <= stepIdx ? "bg-primary" : "bg-border hover:bg-border-strong"
              }`}
            />
          ))}
        </div>

        {/* Single Focused Activity Card */}
        <section className="bg-surface border border-border rounded-lg p-xl md:p-2xl shadow-sm flex flex-col gap-xl">
          <div className="flex flex-wrap items-center justify-between gap-sm">
            <span className="px-md py-xs rounded-full bg-primary-container text-on-primary-container font-label text-label-md">
              {step.badge}
            </span>
            <span className="font-label text-label-sm text-on-surface-secondary">
              {step.criterion}
            </span>
          </div>

          <div className="flex flex-col gap-md">
            <h1 className="font-headline text-headline-md text-on-surface text-balance">
              {step.prompt}
            </h1>
            <div className="p-lg rounded-md bg-background border border-border">
              <p className="font-body text-body-lg text-on-surface text-pretty">
                {renderOriginalWithHighlight(step.original, step.highlightPhrase)}
              </p>
            </div>
          </div>

          {/* Progressive Hint Box */}
          {showHint ? (
            <div className="p-md rounded-md bg-ai-container border border-border flex items-start gap-sm">
              <span
                className="material-symbols-outlined text-[18px] text-on-ai-container shrink-0"
                aria-hidden="true"
              >
                auto_awesome
              </span>
              <p className="font-body text-body-sm text-on-ai-container">
                {step.hint}
              </p>
            </div>
          ) : null}

          {/* Learner Self-Correction Input */}
          <div className="flex flex-col gap-sm">
            <label
              htmlFor="revision-input"
              className="font-label text-label-md text-on-surface"
            >
              Your revision
            </label>
            <textarea
              id="revision-input"
              rows={3}
              value={currentRevision}
              onChange={(e) =>
                setRevisions((prev) => ({
                  ...prev,
                  [stepIdx]: e.target.value,
                }))
              }
              className="w-full rounded-md border border-border bg-background p-md font-body text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          {/* API Error State (never masked) */}
          {apiError ? (
            <div className="p-md rounded-md bg-error-container border border-border flex items-start gap-md">
              <span
                className="material-symbols-outlined text-[20px] text-error shrink-0"
                aria-hidden="true"
              >
                error
              </span>
              <p className="font-body text-body-sm text-on-error-container">
                {apiError}
              </p>
            </div>
          ) : null}

          {/* Immediate Feedback Banner */}
          {currentFeedback ? (
            <div
              className={`p-md rounded-md border border-border flex items-start gap-md ${
                currentFeedback.passed ? "bg-success-container" : "bg-warning-container"
              }`}
            >
              <span
                className={`material-symbols-outlined text-[20px] shrink-0 ${
                  currentFeedback.passed
                    ? "text-on-success-container"
                    : "text-on-warning-container"
                }`}
                aria-hidden="true"
              >
                {currentFeedback.passed ? "check_circle" : "info"}
              </span>
              <div className="flex flex-col gap-xs">
                <span
                  className={`font-label text-label-md ${
                    currentFeedback.passed
                      ? "text-on-success-container"
                      : "text-on-warning-container"
                  }`}
                >
                  {currentFeedback.title}
                </span>
                <p className="font-body text-body-sm text-on-surface">
                  {currentFeedback.feedback}
                </p>
              </div>
            </div>
          ) : null}

          {/* Clear Next-Step Footer */}
          <footer className="flex flex-wrap items-center justify-between gap-md pt-lg border-t border-border">
            <div className="flex items-center gap-sm">
              {stepIdx > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setStepIdx((prev) => Math.max(0, prev - 1));
                    setApiError(null);
                    setShowHint(false);
                  }}
                  className="px-md py-md rounded bg-surface border border-border text-on-surface-secondary font-label text-label-lg hover:bg-surface-subtle shrink-0 whitespace-nowrap"
                >
                  Previous
                </button>
              ) : null}
              <button
                type="button"
                onClick={handleCheckRevision}
                disabled={checking || !currentRevision.trim()}
                className="px-lg py-md rounded bg-surface border border-border text-on-surface font-label text-label-lg hover:bg-surface-subtle disabled:opacity-60 shrink-0 whitespace-nowrap"
              >
                {checking ? "Checking..." : "Check My Revision"}
              </button>
            </div>
            <button
              type="button"
              onClick={handleContinue}
              className="inline-flex items-center gap-sm px-xl py-md rounded bg-primary text-on-primary font-label text-label-lg hover:opacity-95 shrink-0 whitespace-nowrap"
            >
              <span>
                {stepIdx < SESSION_STEPS.length - 1
                  ? `Continue to Step ${step.stepNum + 1}`
                  : "Finish & View Feedback"}
              </span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          </footer>
        </section>
      </main>
    </div>
  );
}
