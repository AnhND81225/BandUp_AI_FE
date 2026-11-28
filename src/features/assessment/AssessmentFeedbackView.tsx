import { useState } from "react";
import { useAppStore } from "../../store/useAppStore";

type CriterionKey = "tr" | "cc" | "lr" | "gra";

function renderHighlightedParagraph(paragraph: string) {
  const highlights: Array<{ phrase: string; cls: string }> = [
    { phrase: "Public transport systems requires", cls: "bg-warning-container" },
    { phrase: "induced demand", cls: "bg-success-container" },
    { phrase: "On the other hand,", cls: "bg-primary-container" },
  ];

  let nodes: Array<string | { text: string; cls: string }> = [paragraph];

  for (const h of highlights) {
    const nextNodes: Array<string | { text: string; cls: string }> = [];
    for (const part of nodes) {
      if (typeof part !== "string") {
        nextNodes.push(part);
        continue;
      }
      const idx = part.indexOf(h.phrase);
      if (idx === -1) {
        nextNodes.push(part);
      } else {
        if (idx > 0) nextNodes.push(part.slice(0, idx));
        nextNodes.push({ text: h.phrase, cls: h.cls });
        if (idx + h.phrase.length < part.length) {
          nextNodes.push(part.slice(idx + h.phrase.length));
        }
      }
    }
    nodes = nextNodes;
  }

  return nodes.map((part, idx) =>
    typeof part === "string" ? (
      <span key={idx}>{part}</span>
    ) : (
      <span key={idx} className={`px-xs rounded ${part.cls}`}>
        {part.text}
      </span>
    )
  );
}

export function AssessmentFeedbackView() {
  const { navigate, profile, assessment } = useAppStore();
  const [selectedCrit, setSelectedCrit] = useState<CriterionKey>("cc");

  const criteriaList: Array<{ key: CriterionKey }> = [
    { key: "tr" },
    { key: "cc" },
    { key: "lr" },
    { key: "gra" },
  ];

  const activeDetail = assessment.criteria[selectedCrit];
  const paragraphs = assessment.essayText
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface">
      {/* Contextual Header */}
      <header className="sticky top-0 z-20 bg-surface border-b border-border px-lg md:px-2xl py-md flex flex-wrap items-center justify-between gap-md">
        <div className="flex items-center gap-md min-w-0">
          <button
            type="button"
            onClick={() => navigate("exam-center")}
            aria-label="Back to Exam Center"
            className="inline-flex items-center justify-center w-9 h-9 rounded bg-surface border border-border text-on-surface-secondary hover:bg-surface-subtle hover:text-on-surface shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <div className="flex flex-col min-w-0">
            <h1 className="font-headline text-title-md text-on-surface truncate">
              Assessment &amp; Feedback
            </h1>
            <span className="font-label text-label-sm text-on-surface-secondary truncate">
              {assessment.title}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-md shrink-0">
          <button
            type="button"
            onClick={() => navigate("writing-studio")}
            className="inline-flex items-center gap-xs px-lg py-sm rounded bg-surface border border-border text-on-surface font-label text-label-lg hover:bg-surface-subtle shrink-0 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              refresh
            </span>
            <span>Retry Exercise</span>
          </button>
          <button
            type="button"
            onClick={() => navigate("learning-session")}
            className="px-lg py-sm rounded bg-primary text-on-primary font-label text-label-lg hover:opacity-95 shrink-0 whitespace-nowrap"
          >
            Start Cohesion Drill
          </button>
        </div>
      </header>

      {/* Main Assessment Workspace */}
      <main className="flex-1 w-full max-w-6xl mx-auto p-lg md:p-2xl flex flex-col gap-xl">
        {/* Overall Estimated Band & Criterion Breakdown */}
        <section className="bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col gap-xl">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-md pb-lg border-b border-border">
            <div className="flex flex-col gap-xs">
              <span className="font-label text-label-md text-on-surface-secondary">
                Estimated Practice Score (Non-official)
              </span>
              <div className="flex items-baseline gap-md">
                <span className="font-display text-display-md text-primary tabular-nums">
                  Est. Band {assessment.estimatedBand}
                </span>
                <span className="font-body text-body-md text-on-surface-secondary">
                  Target: {profile.targetBand}
                </span>
              </div>
            </div>
            <p className="font-body text-body-sm text-on-surface-secondary max-w-md text-pretty">
              {assessment.summary}
            </p>
          </div>

          {/* 4 IELTS Criteria Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-md">
            {criteriaList.map(({ key }) => {
              const item = assessment.criteria[key];
              const isSelected = key === selectedCrit;
              const scoreNum = parseFloat(item.score) || 6.5;
              const scoreColor = isSelected
                ? "text-on-primary-container"
                : scoreNum >= 7.0
                ? "text-on-success-container"
                : "text-on-surface";

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedCrit(key)}
                  aria-pressed={isSelected}
                  className={`text-left p-md rounded-md flex flex-col gap-xs transition-colors duration-150 ${
                    isSelected
                      ? "border-2 border-primary bg-primary-container"
                      : "border border-border bg-background hover:border-primary"
                  }`}
                >
                  <span
                    className={`font-label text-label-sm ${
                      isSelected ? "text-on-primary-container" : "text-on-surface-secondary"
                    }`}
                  >
                    {item.label}
                  </span>
                  <span className={`font-headline text-headline-md tabular-nums ${scoreColor}`}>
                    {item.score}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Highlighted Evidence & Personalized Explanations */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-xl items-start">
          {/* Left: Submission with Highlighted Evidence (7 cols) */}
          <article className="lg:col-span-7 bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col gap-lg">
            <div className="flex items-center justify-between gap-sm">
              <h2 className="font-title text-title-lg text-on-surface">
                Highlighted Evidence
              </h2>
              <span className="font-label text-label-sm text-on-surface-secondary">
                Your submitted draft
              </span>
            </div>

            <div className="flex flex-col gap-md font-body text-body-md text-on-surface leading-relaxed">
              {paragraphs.map((p, idx) => (
                <p key={idx}>{renderHighlightedParagraph(p)}</p>
              ))}
            </div>
          </article>

          {/* Right: Personalized Explanations & Improvement Suggestions (5 cols) */}
          <aside className="lg:col-span-5 bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col gap-lg">
            <div className="flex items-center gap-sm">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-ai-container text-on-ai-container shrink-0">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  auto_awesome
                </span>
              </span>
              <h2 className="font-title text-title-lg text-on-surface">
                {activeDetail.label} ({activeDetail.score})
              </h2>
            </div>

            <div className="p-md rounded-md bg-background border border-border flex flex-col gap-xs">
              <span className="font-label text-label-md text-on-surface">
                Why this score?
              </span>
              <p className="font-body text-body-sm text-on-surface-secondary text-pretty">
                {activeDetail.why}
              </p>
            </div>

            <div className="p-md rounded-md bg-ai-container border border-border flex flex-col gap-xs">
              <span className="font-label text-label-md text-on-ai-container">
                How to improve to 7.0+
              </span>
              <p className="font-body text-body-sm text-on-surface text-pretty">
                {activeDetail.how}
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate("writing-studio")}
              className="w-full py-md rounded bg-primary text-on-primary font-label text-label-lg hover:opacity-95 whitespace-nowrap"
            >
              Retry Exercise
            </button>
          </aside>
        </section>
      </main>
    </div>
  );
}
