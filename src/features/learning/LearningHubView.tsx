import { useState } from "react";
import { AppShell } from "../../components/layout/AppShell";
import { LIBRARY_LESSONS } from "../../data/mockCurriculum";
import { useAppStore } from "../../store/useAppStore";

const CATEGORIES = [
  "all",
  "Writing",
  "Speaking",
  "Reading",
  "Listening",
  "Vocabulary",
  "Grammar",
] as const;

export function LearningHubView() {
  const { profile, navigate, coachOpen, setCoachOpen } = useAppStore();
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [search, setSearch] = useState("");

  const filteredLessons = LIBRARY_LESSONS.filter((lesson) => {
    const matchCat =
      activeCategory === "all" || lesson.category === activeCategory;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      lesson.title.toLowerCase().includes(q) ||
      lesson.description.toLowerCase().includes(q) ||
      lesson.category.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  return (
    <AppShell
      coachContext="Learning Hub"
      coachInsightTitle="Suggested sequence"
      coachInsightBody='Finish the remaining 60% of "Concession Clauses" first, then jump into the 10-minute Agreement drill to lock in your Writing Band 7.0 foundation.'
      coachPlaceholder="e.g., Which lesson helps Part 3?"
      coachInputLabel="Ask about a lesson"
      coachQuickActionsLabel="Filter shortcuts"
      coachQuickActions={[
        {
          label: "Show Writing lessons only",
          onClick: () => setActiveCategory("Writing"),
        },
        {
          label: "Show Grammar drills",
          onClick: () => setActiveCategory("Grammar"),
        },
      ]}
    >
      {/* Page Header */}
      <section className="flex flex-col gap-lg">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-md">
          <div className="flex flex-col gap-xs">
            <h1 className="font-headline text-headline-lg text-on-surface text-balance">
              Learning Hub
            </h1>
            <p className="font-body text-body-md text-on-surface-secondary text-pretty max-w-prose">
              Structured lessons across all four IELTS skills plus Vocabulary and Grammar, adapted to your {profile.targetBand} target.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCoachOpen(!coachOpen)}
            aria-expanded={coachOpen}
            className="hidden lg:inline-flex items-center gap-sm px-lg py-sm rounded bg-ai-container text-on-ai-container font-label text-label-lg hover:opacity-90 transition-opacity duration-150 shrink-0 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              auto_awesome
            </span>
            <span>AI Coach</span>
          </button>
        </div>

        {/* Category Filter Tabs + Search */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-md">
          <div
            role="tablist"
            aria-label="Lesson categories"
            className="flex flex-wrap items-center gap-xs p-xs rounded-md bg-surface border border-border"
          >
            {CATEGORIES.map((cat) => {
              const selected = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveCategory(cat)}
                  className={`shrink-0 px-md py-sm rounded-sm font-label text-label-md whitespace-nowrap transition-colors duration-150 ${
                    selected
                      ? "bg-primary-container text-on-primary-container"
                      : "text-on-surface-secondary hover:text-on-surface"
                  }`}
                >
                  {cat === "all" ? "All" : cat}
                </button>
              );
            })}
          </div>

          <div className="relative w-full xl:w-64 shrink-0">
            <span
              className="material-symbols-outlined text-[18px] text-on-surface-secondary absolute left-md top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search lessons..."
              className="w-full rounded border border-border bg-surface pl-2xl pr-md py-sm font-body text-body-sm text-on-surface placeholder:text-on-surface-secondary focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Personalized Recommendations */}
      <section className="flex flex-col gap-md">
        <div className="flex items-center justify-between gap-sm">
          <div className="flex items-center gap-sm">
            <span
              className="material-symbols-outlined text-[20px] text-ai-accent"
              aria-hidden="true"
            >
              auto_awesome
            </span>
            <h2 className="font-title text-title-lg text-on-surface">
              Recommended for your {profile.targetBand} goal
            </h2>
          </div>
          <span className="font-label text-label-sm text-on-surface-secondary">
            Based on Mistake DNA
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-xl items-stretch">
          <article className="bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col justify-between gap-lg h-full">
            <div className="flex flex-col gap-md">
              <div className="flex items-center justify-between gap-sm">
                <span className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-ai-container text-on-ai-container font-label text-label-sm shrink-0">
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    auto_awesome
                  </span>
                  <span>AI Pick · Writing</span>
                </span>
                <span className="font-label text-label-sm text-on-surface-secondary tabular-nums shrink-0">
                  15 min · Band 6.5–7.5
                </span>
              </div>
              <h3 className="font-title text-title-lg text-on-surface">
                Concession Clauses Without Mechanical Linkers
              </h3>
              <p className="font-body text-body-sm text-on-surface-secondary text-pretty">
                Directly targets your 3x overuse of "On the other hand" in recent Task 2 drafts.
              </p>
            </div>
            <footer className="flex items-center justify-between gap-md pt-md border-t border-border">
              <div className="flex items-center gap-sm min-w-0">
                <div className="w-20 h-2 rounded-full bg-surface-subtle overflow-hidden shrink-0">
                  <div className="h-full w-[40%] rounded-full bg-primary" />
                </div>
                <span className="font-label text-label-sm text-on-surface-secondary tabular-nums">
                  40%
                </span>
              </div>
              <button
                type="button"
                onClick={() => navigate("learning-session")}
                className="px-lg py-sm rounded bg-primary text-on-primary font-label text-label-md hover:opacity-95 shrink-0 whitespace-nowrap"
              >
                Continue
              </button>
            </footer>
          </article>

          <article className="bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col justify-between gap-lg h-full">
            <div className="flex flex-col gap-md">
              <div className="flex items-center justify-between gap-sm">
                <span className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-ai-container text-on-ai-container font-label text-label-sm shrink-0">
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    auto_awesome
                  </span>
                  <span>AI Pick · Grammar</span>
                </span>
                <span className="font-label text-label-sm text-on-surface-secondary tabular-nums shrink-0">
                  10 min · Band 6.0–7.0
                </span>
              </div>
              <h3 className="font-title text-title-lg text-on-surface">
                Subject-Verb Agreement with Collective Nouns
              </h3>
              <p className="font-body text-body-sm text-on-surface-secondary text-pretty">
                Eliminate agreement slips with uncountable academic nouns like "research", "equipment", and "data".
              </p>
            </div>
            <footer className="flex items-center justify-between gap-md pt-md border-t border-border">
              <div className="flex items-center gap-sm min-w-0">
                <div className="w-20 h-2 rounded-full bg-surface-subtle overflow-hidden shrink-0">
                  <div className="h-full w-0 rounded-full bg-primary" />
                </div>
                <span className="font-label text-label-sm text-on-surface-secondary tabular-nums">
                  Not started
                </span>
              </div>
              <button
                type="button"
                onClick={() => navigate("learning-session")}
                className="px-lg py-sm rounded bg-primary text-on-primary font-label text-label-md hover:opacity-95 shrink-0 whitespace-nowrap"
              >
                Start Lesson
              </button>
            </footer>
          </article>
        </div>
      </section>

      {/* All Lessons Grid */}
      <section className="flex flex-col gap-md">
        <div className="flex items-center justify-between gap-sm">
          <h2 className="font-title text-title-lg text-on-surface">Lesson Library</h2>
          <span className="font-label text-label-sm text-on-surface-secondary tabular-nums">
            {filteredLessons.length}{" "}
            {filteredLessons.length === 1 ? "lesson" : "lessons"}
          </span>
        </div>

        {filteredLessons.length === 0 ? (
          <div className="bg-surface border border-border rounded-lg p-xl text-center flex flex-col items-center gap-sm">
            <span className="font-title text-title-md text-on-surface">
              No matching lessons found
            </span>
            <p className="font-body text-body-sm text-on-surface-secondary">
              Try clearing your search or switching back to All categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory("all");
                setSearch("");
              }}
              className="px-md py-sm rounded bg-primary-container text-on-primary-container font-label text-label-md"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-lg items-stretch">
            {filteredLessons.map((lesson) => {
              const isDone = lesson.progress === 100;
              return (
                <article
                  key={lesson.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => navigate(lesson.route)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      navigate(lesson.route);
                    }
                  }}
                  className="bg-surface border border-border rounded-lg p-lg shadow-sm flex flex-col justify-between gap-lg h-full hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-150 cursor-pointer"
                >
                  <div className="flex flex-col gap-sm">
                    <div className="flex items-center justify-between gap-sm">
                      <span className="inline-flex items-center gap-xs px-sm py-xs rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
                        {lesson.category}
                      </span>
                      <span className="font-label text-label-sm text-on-surface-secondary tabular-nums">
                        {lesson.meta}
                      </span>
                    </div>
                    <h3 className="font-title text-title-md text-on-surface">
                      {lesson.title}
                    </h3>
                    <p className="font-body text-body-sm text-on-surface-secondary">
                      {lesson.description}
                    </p>
                  </div>

                  <div className="flex flex-col gap-sm pt-sm border-t border-border">
                    <div className="flex items-center justify-between">
                      <span className="font-label text-label-sm text-on-surface-secondary">
                        Progress
                      </span>
                      <span
                        className={`font-label text-label-sm tabular-nums ${
                          isDone
                            ? "text-on-success-container"
                            : lesson.progress > 0
                            ? "text-primary"
                            : "text-on-surface-secondary"
                        }`}
                      >
                        {lesson.progress}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-surface-subtle overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          isDone ? "bg-success" : "bg-primary"
                        }`}
                        style={{ width: `${lesson.progress}%` }}
                      />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </AppShell>
  );
}
