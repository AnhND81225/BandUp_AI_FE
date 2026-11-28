import { useState } from "react";
import { AppShell } from "../../components/layout/AppShell";
import { MISTAKE_DNA_ITEMS } from "../../data/mockCurriculum";
import { useAppStore } from "../../store/useAppStore";

const CATEGORIES = [
  "all",
  "Grammar",
  "Vocabulary",
  "Pronunciation",
  "Coherence",
  "Comprehension",
] as const;

export function MistakeDNAView() {
  const { navigate, coachOpen, setCoachOpen, setListeningStartMode } =
    useAppStore();
  const [selectedCat, setSelectedCat] = useState<string>("all");

  const filtered = MISTAKE_DNA_ITEMS.filter(
    (m) => selectedCat === "all" || m.category === selectedCat
  );

  return (
    <AppShell
      coachContext="Mistake DNA"
      coachInsightTitle="Highest-leverage fix"
      coachInsightBody="Clearing your 4 Subject-Verb Agreement slips and 3 mechanical linkers will remove the two biggest blockers keeping your Writing at Est. 6.0."
      coachPlaceholder="e.g., Why is 'data' singular?"
      coachInputLabel="Ask about a pattern"
    >
      {/* Page Header */}
      <section className="flex flex-col gap-lg">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-md">
          <div className="flex flex-col gap-xs">
            <div className="flex items-center gap-sm">
              <span className="inline-flex items-center px-md py-xs rounded-full bg-ai-container text-on-ai-container font-label text-label-sm">
                My Progress · Diagnostics
              </span>
              <button
                type="button"
                onClick={() => navigate("my-progress")}
                className="font-label text-label-sm text-primary hover:underline"
              >
                View Skill Tree →
              </button>
            </div>
            <h1 className="font-headline text-headline-lg text-on-surface text-balance">
              Mistake DNA
            </h1>
            <p className="font-body text-body-md text-on-surface-secondary text-pretty max-w-prose">
              Recurring patterns grouped by skill area, tracked with real examples from your Writing, Speaking, and Reading attempts.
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
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Mistake categories"
          className="flex flex-wrap items-center gap-xs p-xs rounded-md bg-surface border border-border w-fit"
        >
          {CATEGORIES.map((cat) => {
            const active = selectedCat === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCat(cat)}
                className={`px-md py-sm rounded-sm font-label text-label-md whitespace-nowrap ${
                  active
                    ? "bg-primary-container text-on-primary-container"
                    : "text-on-surface-secondary hover:text-on-surface"
                }`}
              >
                {cat === "all" ? `All (${MISTAKE_DNA_ITEMS.length})` : cat}
              </button>
            );
          })}
        </div>
      </section>

      {/* Improvement Trend & Frequency Bento Row */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-xl items-stretch">
        <article className="xl:col-span-7 bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col justify-between gap-lg">
          <div className="flex items-start justify-between gap-md">
            <div className="flex flex-col gap-xs">
              <h2 className="font-title text-title-lg text-on-surface">
                Error Trend
              </h2>
              <p className="font-body text-body-sm text-on-surface-secondary">
                Recurring slips per 100 words / min
              </p>
            </div>
            <span className="px-md py-xs rounded-full bg-success-container text-on-success-container font-label text-label-sm tabular-nums shrink-0">
              -34% vs 3 weeks ago
            </span>
          </div>

          <div className="grid grid-cols-4 gap-md items-end h-32 pt-md">
            {[
              { label: "Wk 1 (18)", pct: "85%", cls: "bg-surface-subtle border border-border", txt: "text-on-surface-secondary" },
              { label: "Wk 2 (15)", pct: "70%", cls: "bg-surface-subtle border border-border", txt: "text-on-surface-secondary" },
              { label: "Wk 3 (12)", pct: "55%", cls: "bg-primary-container border border-primary", txt: "text-on-surface-secondary" },
              { label: "Now (9)", pct: "42%", cls: "bg-primary", txt: "text-primary" },
            ].map((bar) => (
              <div key={bar.label} className="flex flex-col items-center gap-xs h-full justify-end">
                <div
                  className={`w-full max-w-[48px] rounded-t ${bar.cls}`}
                  style={{ height: bar.pct }}
                />
                <span className={`font-label text-label-sm tabular-nums ${bar.txt}`}>
                  {bar.label}
                </span>
              </div>
            ))}
          </div>
        </article>

        <article className="xl:col-span-5 bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col justify-between gap-md">
          <div className="flex flex-col gap-xs">
            <h2 className="font-title text-title-lg text-on-surface">
              Frequency by Category
            </h2>
            <p className="font-body text-body-sm text-on-surface-secondary">
              Last 14 days across all studios
            </p>
          </div>
          <div className="flex flex-col gap-sm">
            {[
              { name: "Grammar", val: "4x · High priority", cls: "text-on-warning-container" },
              { name: "Coherence", val: "3x · High priority", cls: "text-on-warning-container" },
              { name: "Pronunciation", val: "3x · Improving", cls: "text-primary" },
              { name: "Vocabulary", val: "2x · Steady", cls: "text-on-surface-secondary" },
              { name: "Comprehension", val: "1x · Low", cls: "text-on-success-container" },
            ].map((row) => (
              <div key={row.name} className="flex items-center justify-between gap-sm">
                <span className="font-body text-body-sm text-on-surface">{row.name}</span>
                <span className={`font-label text-label-sm tabular-nums ${row.cls}`}>
                  {row.val}
                </span>
              </div>
            ))}
          </div>
        </article>
      </section>

      {/* Recurring Mistake Clusters */}
      <section className="flex flex-col gap-md">
        <h2 className="font-title text-title-lg text-on-surface">
          Recurring Mistake Clusters
        </h2>

        <div className="flex flex-col gap-md">
          {filtered.map((item) => {
            const countBadge =
              item.badgeTone === "warning"
                ? "bg-warning-container text-on-warning-container"
                : item.badgeTone === "success"
                ? "bg-success-container text-on-success-container"
                : "bg-primary-container text-on-primary-container";
            const isPrimaryBtn =
              item.category === "Grammar" || item.category === "Coherence";

            return (
              <article
                key={item.id}
                className="bg-surface border border-border rounded-lg p-lg shadow-sm flex flex-col gap-md"
              >
                <div className="flex flex-wrap items-center justify-between gap-sm">
                  <div className="flex flex-wrap items-center gap-sm">
                    <span
                      className={`px-sm py-xs rounded-full font-label text-label-sm tabular-nums ${countBadge}`}
                    >
                      {item.count}
                    </span>
                    <span className="px-sm py-xs rounded-full bg-surface-subtle font-label text-label-sm text-on-surface">
                      {item.category}
                    </span>
                    <h3 className="font-title text-title-md text-on-surface">
                      {item.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (item.targetRoute === "listening-studio") {
                        setListeningStartMode("shadowing");
                      }
                      navigate(item.targetRoute);
                    }}
                    className={`px-md py-xs rounded font-label text-label-md shrink-0 whitespace-nowrap ${
                      isPrimaryBtn
                        ? "bg-primary text-on-primary hover:opacity-95"
                        : "bg-surface border border-border text-on-surface hover:bg-surface-subtle"
                    }`}
                  >
                    {item.actionLabel}
                  </button>
                </div>

                <div className="p-md rounded-md bg-background border border-border flex flex-col gap-xs">
                  <span className="font-label text-label-sm text-on-surface-secondary">
                    {item.source}
                  </span>
                  {item.wrongExample ? (
                    <p className="font-body text-body-sm text-on-surface">
                      Attempt:{" "}
                      <span className="text-error line-through">
                        {item.wrongExample}
                      </span>{" "}
                      →{" "}
                      <span className="text-on-success-container font-medium">
                        {item.rightExample}
                      </span>
                    </p>
                  ) : (
                    <p className="font-body text-body-sm text-on-surface">
                      {item.note}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </AppShell>
  );
}
