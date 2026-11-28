import { useState } from "react";
import { SafeImage } from "../../components/common/SafeImage";
import { AppShell } from "../../components/layout/AppShell";
import {
  ASSETS,
  MISTAKE_DNA_ITEMS,
  PRIORITY_SKILLS,
  SESSION_PRESETS,
} from "../../data/mockCurriculum";
import { useAppStore } from "../../store/useAppStore";
import { StudyDuration } from "../../types/bandup";

const DURATIONS: StudyDuration[] = ["5", "15", "30", "60"];

export function TodayDashboard() {
  const {
    profile,
    navigate,
    selectedDuration,
    setSelectedDuration,
    coachOpen,
    setCoachOpen,
    sendCoachQuestion,
    setListeningStartMode,
  } = useAppStore();

  const [expandedMistakeId, setExpandedMistakeId] = useState<string>("sv-agreement");
  const [previewOpen, setPreviewOpen] = useState(false);

  const preset = SESSION_PRESETS[selectedDuration];
  const todayMistakes = MISTAKE_DNA_ITEMS.slice(0, 3);

  return (
    <AppShell
      coachContext="Today's Plan"
      coachInsightTitle="Why this session today?"
      coachInsightBody="Your Reading and Listening are already near Band 7.0, but Writing Coherence dropped to 6.0 in your last two drafts. Fixing paragraph transitions gives you the fastest path to 7.5."
      coachPlaceholder="e.g., Why is Coherence 6.0?"
      coachInputLabel="Ask about today's plan"
      coachQuickActions={[
        {
          label: "Swap to Speaking Part 2 instead",
          icon: "swap_horiz",
          onClick: () => navigate("speaking-studio"),
        },
        {
          label: "Explain my 4 agreement errors",
          icon: "arrow_forward",
          onClick: () =>
            sendCoachQuestion(
              "Today's Plan",
              "Explain why I keep making subject-verb agreement errors with collective nouns in Task 2."
            ),
        },
      ]}
    >
      {/* Top Greeting & Goal Header */}
      <section className="flex flex-col gap-lg">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-md">
          <div className="flex flex-col gap-xs">
            <div className="flex flex-wrap items-center gap-sm">
              <span
                role="status"
                className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-primary-container text-on-primary-container font-label text-label-md tabular-nums shrink-0"
              >
                Est. Band {profile.estimatedBand}
              </span>
              <span className="font-body text-body-sm text-on-surface-secondary tabular-nums">
                Target {profile.targetBand} · IELTS {profile.examTrack} in{" "}
                {profile.daysUntilExam} days
              </span>
            </div>
            <h1 className="font-headline text-headline-lg text-on-surface text-balance">
              Good morning, {profile.name.split(" ")[0]}
            </h1>
            <p className="font-body text-body-md text-on-surface-secondary text-pretty max-w-prose">
              Pick how much time you have right now, and BandUp will adapt your next focused step.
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

        {/* Study Time Selector (5, 15, 30, 60 min) */}
        <div className="flex flex-wrap items-center gap-md">
          <span className="font-label text-label-md text-on-surface-secondary">
            Available time:
          </span>
          <div
            role="tablist"
            aria-label="Study time selector"
            className="inline-flex items-center gap-xs p-xs rounded-md bg-surface border border-border"
          >
            {DURATIONS.map((dur) => {
              const active = selectedDuration === dur;
              return (
                <button
                  key={dur}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setSelectedDuration(dur)}
                  className={`shrink-0 px-md py-sm rounded-sm font-label text-label-lg transition-colors duration-150 tabular-nums whitespace-nowrap ${
                    active
                      ? "bg-primary-container text-on-primary-container"
                      : "text-on-surface-secondary hover:text-on-surface"
                  }`}
                >
                  {dur} min
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bento Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-xl items-stretch">
        {/* Hero Card: Today's Recommended Learning Session */}
        <article className="xl:col-span-12 bg-surface border border-border rounded-lg p-xl shadow-sm grid grid-cols-1 md:grid-cols-12 gap-xl items-center">
          <div className="md:col-span-8 flex flex-col gap-lg">
            <div className="flex flex-wrap items-center gap-sm">
              <span
                role="status"
                className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-ai-container text-on-ai-container font-label text-label-md"
              >
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                  auto_awesome
                </span>
                <span>Today's Recommended Session</span>
              </span>
              <span className="font-label text-label-md text-on-surface-secondary tabular-nums">
                {preset.meta}
              </span>
            </div>

            <div className="flex flex-col gap-sm">
              <h2 className="font-headline text-headline-md text-on-surface text-balance">
                {preset.title}
              </h2>
              <p className="font-body text-body-md text-on-surface-secondary text-pretty max-w-prose">
                {preset.desc}
              </p>
            </div>

            {/* Actionable Step Preview */}
            <div className="flex flex-wrap items-center gap-lg pt-xs">
              {preset.steps.map((step, idx) => (
                <div key={step} className="flex items-center gap-sm">
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm tabular-nums">
                    {idx + 1}
                  </span>
                  <span className="font-body text-body-sm text-on-surface">{step}</span>
                </div>
              ))}
            </div>

            {previewOpen ? (
              <div className="p-md rounded-md bg-background border border-border flex flex-col gap-xs">
                <span className="font-label text-label-sm text-primary">
                  Session Prompt Preview
                </span>
                <p className="font-body text-body-sm text-on-surface">
                  "Some people believe governments should invest in public transport rather than building wider roads. To what extent do you agree or disagree?" — Focus on natural concession structures instead of sentence-initial mechanical linkers.
                </p>
              </div>
            ) : null}

            <footer className="flex flex-wrap items-center gap-md pt-sm">
              <button
                type="button"
                onClick={() => navigate(preset.targetRoute)}
                className="inline-flex items-center justify-center gap-sm px-xl py-md rounded bg-primary text-on-primary font-label text-label-lg hover:opacity-95 transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 whitespace-nowrap shrink-0"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  play_arrow
                </span>
                <span>{preset.cta}</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewOpen((v) => !v)}
                className="inline-flex items-center justify-center gap-sm px-lg py-md rounded bg-surface border border-border text-on-surface font-label text-label-lg hover:bg-surface-subtle transition-colors duration-150 whitespace-nowrap shrink-0"
              >
                <span>{previewOpen ? "Hide Preview" : "Preview Prompt"}</span>
              </button>
            </footer>
          </div>

          <div className="md:col-span-4 flex justify-center md:justify-end">
            <SafeImage
              src={ASSETS.todayIllustration}
              alt="Adaptive writing session notebook illustration"
              fallbackIcon="menu_book"
              fallbackLabel="Writing Session"
              className="w-full max-w-[280px] h-48 object-cover rounded-md border border-border"
            />
          </div>
        </article>

        {/* Priority Skills Bento Card (6 cols) */}
        <article className="xl:col-span-6 bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col justify-between gap-lg h-full">
          <header className="flex items-start justify-between gap-md">
            <div className="flex flex-col gap-xs">
              <h2 className="font-title text-title-lg text-on-surface">Priority Skills</h2>
              <p className="font-body text-body-sm text-on-surface-secondary">
                Focused on closing your {profile.targetBand} gap
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate("my-progress")}
              className="font-label text-label-md text-primary hover:underline shrink-0 whitespace-nowrap"
            >
              Skill Tree
            </button>
          </header>

          <div className="flex flex-col gap-lg">
            {PRIORITY_SKILLS.map((skill) => {
              const badgeClasses =
                skill.badgeTone === "warning"
                  ? "bg-warning-container text-on-warning-container"
                  : skill.badgeTone === "success"
                  ? "bg-success-container text-on-success-container"
                  : "bg-primary-container text-on-primary-container";
              const barColorClass =
                skill.barColor === "ai-accent"
                  ? "bg-ai-accent"
                  : skill.barColor === "success"
                  ? "bg-success"
                  : "bg-primary";
              const iconColorClass =
                skill.barColor === "ai-accent"
                  ? "text-ai-accent"
                  : skill.barColor === "success"
                  ? "text-on-success-container"
                  : "text-primary";

              return (
                <div
                  key={skill.id}
                  className="flex flex-col gap-sm p-md rounded-md bg-background border border-border"
                >
                  <div className="flex items-center justify-between gap-sm">
                    <div className="flex items-center gap-sm min-w-0">
                      <span
                        className={`material-symbols-outlined text-[18px] shrink-0 ${iconColorClass}`}
                        aria-hidden="true"
                      >
                        {skill.icon}
                      </span>
                      <span className="font-title text-title-md text-on-surface truncate">
                        {skill.name}
                      </span>
                    </div>
                    <span
                      role="status"
                      className={`inline-flex items-center px-sm py-xs rounded-full font-label text-label-sm tabular-nums shrink-0 ${badgeClasses}`}
                    >
                      {skill.estBand}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-subtle overflow-hidden">
                    <div
                      className={`h-full rounded-full ${barColorClass}`}
                      style={{ width: `${skill.progressPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-sm">
                    <span className="font-body text-body-sm text-on-surface-secondary">
                      {skill.subtitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate(skill.route)}
                      className="font-label text-label-md text-primary hover:underline shrink-0 whitespace-nowrap"
                    >
                      {skill.ctaLabel}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </article>

        {/* Recurring Mistakes (Mistake DNA) Bento Card (6 cols) */}
        <article className="xl:col-span-6 bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col justify-between gap-lg h-full">
          <header className="flex items-start justify-between gap-md">
            <div className="flex flex-col gap-xs">
              <h2 className="font-title text-title-lg text-on-surface">
                Recurring Mistakes
              </h2>
              <p className="font-body text-body-sm text-on-surface-secondary">
                Patterns detected across your last 5 sessions
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate("mistake-dna")}
              className="font-label text-label-md text-primary hover:underline shrink-0 whitespace-nowrap"
            >
              Mistake DNA
            </button>
          </header>

          <div className="flex flex-col gap-md">
            {todayMistakes.map((item) => {
              const isExpanded = expandedMistakeId === item.id;
              const badgeClasses =
                item.badgeTone === "warning"
                  ? "text-on-warning-container bg-warning-container"
                  : "text-on-primary-container bg-primary-container";
              const shortTitle =
                item.id === "sv-agreement"
                  ? "Subject-Verb Agreement"
                  : item.id === "mechanical-linkers"
                  ? "Overused Transition Phrases"
                  : "Short vs. Long Vowel Contrast";

              return (
                <div
                  key={item.id}
                  className="rounded-md border border-border bg-surface overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() =>
                      setExpandedMistakeId(isExpanded ? "" : item.id)
                    }
                    className="w-full p-md flex items-center justify-between gap-md text-left hover:bg-surface-subtle transition-colors duration-150"
                  >
                    <div className="flex flex-col gap-xs min-w-0">
                      <div className="flex items-center gap-sm">
                        <span
                          className={`font-label text-label-md px-sm py-xs rounded-full tabular-nums ${badgeClasses}`}
                        >
                          {item.count}
                        </span>
                        <span className="font-title text-title-md text-on-surface truncate">
                          {shortTitle}
                        </span>
                      </div>
                      <span className="font-body text-body-sm text-on-surface-secondary">
                        {item.subtitle}
                      </span>
                    </div>
                    <span
                      className="material-symbols-outlined text-[20px] text-on-surface-secondary shrink-0"
                      aria-hidden="true"
                    >
                      {isExpanded ? "expand_less" : "expand_more"}
                    </span>
                  </button>

                  {isExpanded ? (
                    <div className="px-md pb-md pt-xs border-t border-border bg-background flex flex-col gap-sm">
                      {item.wrongExample ? (
                        <p className="font-body text-body-sm text-on-surface">
                          Your draft:{" "}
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
                      <div className="flex items-center justify-between gap-sm">
                        <span className="font-label text-label-sm text-on-surface-secondary">
                          {item.id === "sv-agreement"
                            ? "Last seen: Yesterday"
                            : item.lastSeen}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (item.targetRoute === "listening-studio") {
                              setListeningStartMode("shadowing");
                            }
                            navigate(item.targetRoute);
                          }}
                          className="font-label text-label-md text-primary hover:underline whitespace-nowrap"
                        >
                          {item.id === "sv-agreement"
                            ? "Fix 3 examples"
                            : item.id === "mechanical-linkers"
                            ? "Open drill"
                            : "Shadow audio"}
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </article>
      </div>
    </AppShell>
  );
}
