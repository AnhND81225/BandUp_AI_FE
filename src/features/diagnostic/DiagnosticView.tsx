import { useState } from "react";
import { useAppStore } from "../../store/useAppStore";

const Q_LABELS = [
  "1. Grammar & Cohesion",
  "2. Reading Inference",
  "3. Lexical Precision",
  "4. Quick Writing",
];

export function DiagnosticView() {
  const { navigate } = useAppStore();
  const [currentQ, setCurrentQ] = useState(1);
  const [showingResult, setShowingResult] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const [q1Choice, setQ1Choice] = useState(1);
  const [q2Choice, setQ2Choice] = useState(1);
  const [q3Choice, setQ3Choice] = useState(0);
  const [q4Text, setQ4Text] = useState(
    "Learning another language at university broadens career opportunities and helps students collaborate across cultures more confidently."
  );

  const wordCount = q4Text.trim().split(/\s+/).filter(Boolean).length;
  const minsLeft = 5 - currentQ;

  const grammarScore = q1Choice === 1 ? 72 : 55;
  const readingScore = q2Choice === 1 ? 86 : 62;
  const lexicalScore = q3Choice === 0 ? 80 : 60;
  const writingFluencyScore = Math.min(92, Math.max(35, wordCount * 3));

  const handleNext = () => {
    if (showingResult) {
      navigate("today");
      return;
    }
    if (currentQ < 4) {
      setCurrentQ((q) => q + 1);
    } else {
      setShowingResult(true);
    }
  };

  const handleBack = () => {
    if (showingResult) {
      setShowingResult(false);
      setCurrentQ(4);
    } else if (currentQ > 1) {
      setCurrentQ((q) => q - 1);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface">
      {/* Distraction-free Diagnostic Header */}
      <header className="sticky top-0 z-20 bg-surface border-b border-border px-lg md:px-2xl py-md flex items-center justify-between gap-md">
        <div className="flex items-center gap-md">
          <button
            type="button"
            onClick={() => navigate("today")}
            className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-primary text-on-primary shrink-0"
            aria-label="BandUp AI Home"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              trending_up
            </span>
          </button>
          <div className="flex flex-col">
            <span className="font-headline text-title-md text-on-surface leading-tight">
              BandUp AI
            </span>
            <span className="font-label text-label-sm text-on-surface-secondary">
              Adaptive Diagnostic
            </span>
          </div>
        </div>

        <div className="flex items-center gap-md">
          <span className="font-label text-label-md text-on-surface-secondary tabular-nums">
            {showingResult
              ? "Complete · Profile ready"
              : `Question ${currentQ} of 4 · ~${minsLeft} min left`}
          </span>
          <button
            type="button"
            onClick={() => setShowingResult((v) => !v)}
            className="shrink-0 px-md py-sm rounded bg-ai-container text-on-ai-container font-label text-label-md hover:opacity-90 transition-opacity duration-150 whitespace-nowrap"
          >
            {showingResult ? "Back to Questions" : "Preview Profile"}
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto p-lg md:p-2xl flex flex-col gap-xl">
        {/* Segmented Progress Indicator */}
        <nav aria-label="Diagnostic progress" className="flex flex-col gap-sm">
          <div className="grid grid-cols-4 gap-sm">
            {[1, 2, 3, 4].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => {
                  setShowingResult(false);
                  setCurrentQ(q);
                }}
                aria-label={Q_LABELS[q - 1]}
                className={`h-2 rounded-full transition-colors duration-150 ${
                  showingResult || q <= currentQ ? "bg-primary" : "bg-border"
                }`}
              />
            ))}
          </div>
          <div className="hidden sm:grid grid-cols-4 gap-sm">
            {Q_LABELS.map((lbl, idx) => (
              <span
                key={lbl}
                className={`font-label text-label-sm ${
                  !showingResult && idx + 1 === currentQ
                    ? "text-primary"
                    : "text-on-surface-secondary"
                }`}
              >
                {lbl}
              </span>
            ))}
          </div>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl items-start">
          {/* Left: Question / Result Card */}
          <section className="lg:col-span-8 bg-surface border border-border rounded-lg p-xl md:p-2xl shadow-sm flex flex-col justify-between gap-xl min-h-[480px]">
            {!showingResult && currentQ === 1 ? (
              <div className="flex flex-col gap-xl">
                <div className="flex flex-wrap items-center justify-between gap-sm">
                  <span className="inline-flex items-center px-md py-xs rounded-full bg-primary-container text-on-primary-container font-label text-label-md">
                    Grammar & Cohesion
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowHint((h) => !h)}
                    className="inline-flex items-center gap-xs font-label text-label-md text-on-ai-container bg-ai-container px-md py-xs rounded-full hover:opacity-90 whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      lightbulb
                    </span>
                    <span>{showHint ? "Hide AI Hint" : "Show AI Hint"}</span>
                  </button>
                </div>

                <div className="flex flex-col gap-md">
                  <h1 className="font-headline text-headline-md text-on-surface text-balance">
                    Which revision connects these two ideas most naturally for IELTS Writing Task 2?
                  </h1>
                  <div className="p-lg rounded-md bg-background border border-border">
                    <p className="font-body text-body-lg text-on-surface text-pretty">
                      "Remote work reduces daily commuting time.{" "}
                      <span className="underline decoration-warning decoration-2">
                        On the other hand,
                      </span>{" "}
                      it can make spontaneous team collaboration harder."
                    </p>
                  </div>
                  {showHint ? (
                    <div className="p-md rounded-md bg-ai-container border border-border">
                      <p className="font-body text-body-sm text-on-ai-container">
                        Hint: Look for a single-sentence concession structure (like "While...") instead of starting a new sentence with a mechanical linker.
                      </p>
                    </div>
                  ) : null}
                </div>

                <div className="flex flex-col gap-sm" role="radiogroup" aria-label="Question 1 options">
                  {[
                    "A. Remote work reduces commuting; besides, it makes collaboration harder.",
                    "B. While remote work reduces daily commuting time, it can make spontaneous collaboration harder.",
                    "C. Remote work reduces commuting, therefore collaboration is harder.",
                  ].map((text, idx) => {
                    const selected = q1Choice === idx;
                    return (
                      <button
                        key={text}
                        type="button"
                        onClick={() => setQ1Choice(idx)}
                        className={`text-left p-md rounded-md transition-colors duration-150 font-body text-body-md text-on-surface ${
                          selected
                            ? "border-2 border-primary bg-primary-container"
                            : "border border-border bg-surface hover:border-primary"
                        }`}
                      >
                        {text}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {!showingResult && currentQ === 2 ? (
              <div className="flex flex-col gap-xl">
                <span className="inline-flex items-center px-md py-xs rounded-full bg-primary-container text-on-primary-container font-label text-label-md w-fit">
                  Reading · True / False / Not Given
                </span>

                <div className="flex flex-col gap-md">
                  <div className="p-lg rounded-md bg-background border border-border flex flex-col gap-xs">
                    <span className="font-label text-label-sm text-on-surface-secondary">
                      Excerpt · Urban Microgrids
                    </span>
                    <p className="font-body text-body-md text-on-surface text-pretty">
                      "Neighborhood solar microgrids allow surplus electricity to be shared locally during peak demand. Although installation costs remain higher than standard grid hookups, municipal subsidies in three pilot cities reduced payback periods to under six years."
                    </p>
                  </div>
                  <h1 className="font-headline text-headline-md text-on-surface text-balance">
                    Statement: Pilot cities eliminated all upfront installation costs for residents.
                  </h1>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
                  {["True", "False", "Not Given"].map((opt, idx) => {
                    const selected = q2Choice === idx;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setQ2Choice(idx)}
                        className={`p-lg rounded-md font-title text-title-md text-center ${
                          selected
                            ? "border-2 border-primary bg-primary-container text-on-primary-container"
                            : "border border-border bg-surface hover:border-primary text-on-surface"
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {!showingResult && currentQ === 3 ? (
              <div className="flex flex-col gap-xl">
                <span className="inline-flex items-center px-md py-xs rounded-full bg-primary-container text-on-primary-container font-label text-label-md w-fit">
                  Lexical Resource · Collocations
                </span>

                <div className="flex flex-col gap-md">
                  <h1 className="font-headline text-headline-md text-on-surface text-balance">
                    Choose the most natural academic verb to complete the sentence:
                  </h1>
                  <div className="p-lg rounded-md bg-background border border-border">
                    <p className="font-body text-body-lg text-on-surface">
                      "Expanding affordable rail networks can{" "}
                      <span className="px-sm py-xs rounded bg-primary-container text-on-primary-container font-label text-label-lg">
                        {["alleviate", "destroy", "shrink", "cancel"][q3Choice]}
                      </span>{" "}
                      traffic congestion in rapidly growing suburbs."
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
                  {["alleviate", "destroy", "shrink", "cancel"].map((word, idx) => {
                    const selected = q3Choice === idx;
                    return (
                      <button
                        key={word}
                        type="button"
                        onClick={() => setQ3Choice(idx)}
                        className={`text-left p-md rounded-md font-title text-title-md ${
                          selected
                            ? "border-2 border-primary bg-primary-container text-on-primary-container"
                            : "border border-border bg-surface hover:border-primary text-on-surface"
                        }`}
                      >
                        {word}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {!showingResult && currentQ === 4 ? (
              <div className="flex flex-col gap-xl">
                <div className="flex items-center justify-between gap-sm">
                  <span className="inline-flex items-center px-md py-xs rounded-full bg-primary-container text-on-primary-container font-label text-label-md">
                    Writing Calibration · 2–3 sentences
                  </span>
                  <span className="font-label text-label-md text-on-surface-secondary tabular-nums">
                    {wordCount} {wordCount === 1 ? "word" : "words"}
                  </span>
                </div>

                <div className="flex flex-col gap-sm">
                  <h1 className="font-headline text-headline-md text-on-surface text-balance">
                    In 2–3 sentences, explain one benefit of learning a second language at university.
                  </h1>
                  <p className="font-body text-body-sm text-on-surface-secondary">
                    No need to be perfect—this helps BandUp detect your natural sentence variety and grammar habits.
                  </p>
                </div>

                <textarea
                  rows={5}
                  value={q4Text}
                  onChange={(e) => setQ4Text(e.target.value)}
                  className="w-full rounded-md border border-border bg-background p-lg font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>
            ) : null}

            {showingResult ? (
              <div className="flex flex-col gap-xl">
                <div className="flex flex-wrap items-center justify-between gap-sm">
                  <span className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-ai-container text-on-ai-container font-label text-label-md">
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      auto_awesome
                    </span>
                    <span>Initial Learning Profile Ready</span>
                  </span>
                  <span className="font-label text-label-md text-on-success-container bg-success-container px-md py-xs rounded-full tabular-nums">
                    Est. Band 6.5 Baseline
                  </span>
                </div>

                <div className="flex flex-col gap-sm">
                  <h1 className="font-headline text-headline-lg text-on-surface text-balance">
                    Strong Reading instincts, clear path in Writing Cohesion
                  </h1>
                  <p className="font-body text-body-md text-on-surface-secondary text-pretty max-w-prose">
                    Your diagnostic shows solid B2+ comprehension and vocabulary range. Focusing first on complex sentence linking in Task 2 will unlock the fastest jump toward Band 7.5.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
                  <div className="p-lg rounded-md bg-background border border-border flex flex-col gap-xs">
                    <span className="font-label text-label-sm text-on-surface-secondary">
                      Top Strength
                    </span>
                    <span className="font-title text-title-md text-on-surface">
                      Reading Inference (Est. 7.0)
                    </span>
                    <span className="font-body text-body-sm text-on-surface-secondary">
                      Accurate paraphrasing & detail spotting
                    </span>
                  </div>
                  <div className="p-lg rounded-md bg-warning-container border border-border flex flex-col gap-xs">
                    <span className="font-label text-label-sm text-on-warning-container">
                      Priority Focus
                    </span>
                    <span className="font-title text-title-md text-on-surface">
                      Writing Cohesion (Est. 6.0)
                    </span>
                    <span className="font-body text-body-sm text-on-surface-secondary">
                      Reduce mechanical linkers & agreement slips
                    </span>
                  </div>
                </div>
              </div>
            ) : null}

            <footer className="flex items-center justify-between gap-md pt-lg border-t border-border">
              <button
                type="button"
                disabled={!showingResult && currentQ === 1}
                onClick={handleBack}
                className={`inline-flex items-center gap-sm px-lg py-md rounded border border-border text-on-surface font-label text-label-lg transition-colors duration-150 shrink-0 whitespace-nowrap ${
                  !showingResult && currentQ === 1
                    ? "bg-surface-subtle opacity-60 pointer-events-none"
                    : "bg-surface hover:bg-surface-subtle"
                }`}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  arrow_back
                </span>
                <span>Back</span>
              </button>

              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-sm px-xl py-md rounded bg-primary text-on-primary font-label text-label-lg hover:opacity-95 transition-opacity duration-150 shrink-0 whitespace-nowrap"
              >
                <span>
                  {showingResult
                    ? "Go to Today"
                    : currentQ === 4
                    ? "Finish & View Profile"
                    : "Next Question"}
                </span>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  arrow_forward
                </span>
              </button>
            </footer>
          </section>

          {/* Right: Live Initial Learning Profile Sidebar */}
          <aside className="lg:col-span-4 bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col gap-lg">
            <div className="flex items-center justify-between gap-sm">
              <div className="flex flex-col">
                <h2 className="font-title text-title-md text-on-surface">
                  Initial Learning Profile
                </h2>
                <span className="font-label text-label-sm text-on-surface-secondary">
                  Estimated baseline (non-official)
                </span>
              </div>
              <span className="inline-flex items-center px-sm py-xs rounded-full bg-primary-container text-on-primary-container font-label text-label-md tabular-nums shrink-0">
                Est. 6.5
              </span>
            </div>

            <div className="flex flex-col gap-md pt-sm border-t border-border">
              <div className="flex flex-col gap-xs">
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-sm text-on-surface">
                    Grammar & Cohesion
                  </span>
                  <span className="font-label text-label-sm text-on-warning-container tabular-nums">
                    Est. {q1Choice === 1 ? "6.5" : "5.5"}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-subtle overflow-hidden">
                  <div
                    className="h-full rounded-full bg-warning transition-all duration-150"
                    style={{ width: `${grammarScore}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-xs">
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-sm text-on-surface">
                    Reading Inference
                  </span>
                  <span className="font-label text-label-sm text-on-success-container tabular-nums">
                    Est. {q2Choice === 1 ? "7.0" : "6.0"}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-subtle overflow-hidden">
                  <div
                    className="h-full rounded-full bg-success transition-all duration-150"
                    style={{ width: `${readingScore}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-xs">
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-sm text-on-surface">
                    Lexical Precision
                  </span>
                  <span className="font-label text-label-sm text-primary tabular-nums">
                    Est. {q3Choice === 0 ? "6.5" : "5.5"}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-subtle overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-150"
                    style={{ width: `${lexicalScore}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-xs">
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-sm text-on-surface">
                    Writing Fluency
                  </span>
                  <span className="font-label text-label-sm text-on-surface-secondary tabular-nums">
                    {showingResult ? "Calibrated" : "Calibrating"}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-subtle overflow-hidden">
                  <div
                    className="h-full rounded-full bg-ai-accent transition-all duration-150"
                    style={{ width: `${writingFluencyScore}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="p-md rounded-md bg-ai-container border border-border flex flex-col gap-xs">
              <div className="flex items-center gap-xs">
                <span
                  className="material-symbols-outlined text-[16px] text-on-ai-container"
                  aria-hidden="true"
                >
                  auto_awesome
                </span>
                <span className="font-label text-label-md text-on-ai-container">
                  AI Calibration Note
                </span>
              </div>
              <p className="font-body text-body-sm text-on-surface text-pretty">
                Each answer refines your Today Dashboard plan so you never waste time on skills you have already mastered.
              </p>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
