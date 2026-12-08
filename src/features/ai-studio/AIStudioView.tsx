import { OwnedConversation } from "./OwnedConversation";
import { AppShell } from "../../components/layout/AppShell";
import { useAppStore } from "../../store/useAppStore";
import { AppRoute } from "../../types/bandup";

const STUDIO_ROUTES: Record<string, { route: AppRoute; subtitle: string; mode?: "shadowing" }> = {
  "Writing Coach": {
    route: "writing-studio",
    subtitle: "Resume an owned saved draft or choose a published Writing task.",
  },
  "Speaking Examiner": {
    route: "speaking-studio",
    subtitle: "Practise typed turns around your selected guided task. Audio comes later.",
  },
  "AI Roleplay": {
    route: "speaking-studio",
    subtitle: "Roleplay scenarios are unavailable until the approved M10 expansion.",
  },
  "Shadowing Studio": {
    route: "listening-studio",
    subtitle: "Audio and shadowing are unavailable until the approved M10 expansion.",
    mode: "shadowing",
  },
  "Brainstorm Assistant": {
    route: "writing-studio",
    subtitle: "Use your owned guided Writing task for source-backed concepts and hints.",
  },
};

export function AIStudioView() {
  const {
    navigate,
    coachOpen,
    setCoachOpen,
    selectedAIStudio,
    setSelectedAIStudio,
    setListeningStartMode,
  } = useAppStore();

  const launchStudio = (studioName: string) => {
    if (["AI Roleplay", "Shadowing Studio"].includes(studioName)) return;
    setSelectedAIStudio(studioName);
    const cfg = STUDIO_ROUTES[studioName];
    if (cfg?.mode === "shadowing") {
      setListeningStartMode("shadowing");
    }
    if (cfg) navigate(cfg.route);
  };

  const activeCfg = STUDIO_ROUTES[selectedAIStudio] ?? STUDIO_ROUTES["Writing Coach"];

  return (
    <AppShell
      coachContext="AI Studio"
      coachInsightTitle="Where should you start?"
      coachInsightBody="Choose a published task for grounded Writing support. Saved guided text conversations are available; audio and roleplay remain unavailable."
      coachPlaceholder="e.g., How does Shadowing work?"
      coachInputLabel="Ask about a studio"
    >
      <OwnedConversation />
      {/* Page Header */}
      <section className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <h1 className="font-headline text-headline-lg text-on-surface text-balance">AI Studio</h1>
          <p className="font-body text-body-md text-on-surface-secondary text-pretty max-w-prose">
            Guided writing feedback and saved text conversations grounded in reviewed knowledge.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCoachOpen(!coachOpen)}
          aria-expanded={coachOpen}
          className="ui-button hidden lg:inline-flex items-center gap-sm px-lg py-sm rounded bg-ai-container text-on-ai-container font-label text-label-lg hover:opacity-90 transition-opacity duration-150 shrink-0 whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            auto_awesome
          </span>
          <span>AI Coach</span>
        </button>
      </section>

      {/* 5 Studios Bento Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-xl items-stretch">
        {/* 1. Writing Coach */}
        <article className="ui-surface xl:col-span-6 bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col justify-between gap-lg h-full">
          <div className="flex flex-col gap-md">
            <div className="flex items-center justify-between gap-sm">
              <span className="inline-flex items-center justify-center w-11 h-11 rounded-md bg-primary-container text-on-primary-container">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  edit_note
                </span>
              </span>
              <span className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-ai-container text-on-ai-container font-label text-label-sm shrink-0">
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                  auto_awesome
                </span>
                <span>Recommended</span>
              </span>
            </div>

            <div className="flex flex-col gap-xs">
              <h2 className="font-headline text-headline-md text-on-surface">Writing Coach</h2>
              <p className="font-body text-body-md text-on-surface-secondary text-pretty">
                Draft Task 1 & Task 2 essays in a distraction-free editor with progressive hints so
                you fix mistakes yourself.
              </p>
            </div>

            <div className="flex flex-wrap gap-sm">
              <span className="px-sm py-xs rounded-full bg-background border border-border font-label text-label-sm text-on-surface-secondary">
                Task 2 Cohesion
              </span>
              <span className="px-sm py-xs rounded-full bg-background border border-border font-label text-label-sm text-on-surface-secondary">
                Self-correction
              </span>
            </div>
          </div>

          <footer className="flex items-center justify-between gap-md pt-md border-t border-border">
            <span className="font-label text-label-sm text-on-surface-secondary">
              Open your saved writing attempt
            </span>
            <button
              type="button"
              onClick={() => launchStudio("Writing Coach")}
              className="ui-button inline-flex items-center gap-sm px-lg py-sm rounded bg-primary text-on-primary font-label text-label-lg hover:opacity-95 shrink-0 whitespace-nowrap"
            >
              <span>Open Studio</span>
              <span
                className="ui-arrow-island material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                arrow_forward
              </span>
            </button>
          </footer>
        </article>

        {/* 2. Speaking Examiner */}
        <article className="ui-surface xl:col-span-6 bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col justify-between gap-lg h-full">
          <div className="flex flex-col gap-md">
            <div className="flex items-center justify-between gap-sm">
              <span className="inline-flex items-center justify-center w-11 h-11 rounded-md bg-ai-container text-on-ai-container">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  record_voice_over
                </span>
              </span>
              <span className="inline-flex items-center px-md py-xs rounded-full bg-primary-container text-on-primary-container font-label text-label-sm shrink-0">
                Guided text mode
              </span>
            </div>

            <div className="flex flex-col gap-xs">
              <h2 className="font-headline text-headline-md text-on-surface">Speaking Examiner</h2>
              <p className="font-body text-body-md text-on-surface-secondary text-pretty">
                Saved typed conversations with grounded feedback. Audio interviews are planned for a
                later milestone.
              </p>
            </div>

            <div className="flex flex-wrap gap-sm">
              <span className="px-sm py-xs rounded-full bg-background border border-border font-label text-label-sm text-on-surface-secondary">
                Part 2 Cue Cards
              </span>
              <span className="px-sm py-xs rounded-full bg-background border border-border font-label text-label-sm text-on-surface-secondary">
                Part 3 Follow-ups
              </span>
            </div>
          </div>

          <footer className="flex items-center justify-between gap-md pt-md border-t border-border">
            <span className="font-label text-label-sm text-on-surface-secondary">
              Text practice · no audio score
            </span>
            <button
              type="button"
              onClick={() => launchStudio("Speaking Examiner")}
              className="ui-button inline-flex items-center gap-sm px-lg py-sm rounded bg-primary text-on-primary font-label text-label-lg hover:opacity-95 shrink-0 whitespace-nowrap"
            >
              <span>Start Interview</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                mic
              </span>
            </button>
          </footer>
        </article>

        {/* 3. AI Roleplay */}
        <article className="ui-surface xl:col-span-6 2xl:col-span-4 bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col justify-between gap-lg h-full">
          <div className="flex flex-col gap-md">
            <div className="flex items-center justify-between gap-sm">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface-subtle text-primary">
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  forum
                </span>
              </span>
              <span className="font-label text-label-sm text-on-surface-secondary">10–15 min</span>
            </div>
            <div className="flex flex-col gap-xs">
              <h2 className="font-title text-title-lg text-on-surface">AI Roleplay</h2>
              <p className="font-body text-body-sm text-on-surface-secondary text-pretty">
                Practice spontaneous university seminars, campus housing, and workplace discussions.
              </p>
            </div>
          </div>

          <footer className="flex items-center justify-between gap-md pt-md border-t border-border">
            <span className="font-label text-label-sm text-on-surface-secondary">12 scenarios</span>
            <button
              type="button"
              onClick={() => setSelectedAIStudio("AI Roleplay")}
              className="ui-button px-md py-sm rounded bg-surface border border-border text-on-surface font-label text-label-md hover:bg-surface-subtle shrink-0 whitespace-nowrap"
            >
              Choose Scene
            </button>
          </footer>
        </article>

        {/* 4. Shadowing Studio */}
        <article className="ui-surface xl:col-span-6 2xl:col-span-4 bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col justify-between gap-lg h-full">
          <div className="flex flex-col gap-md">
            <div className="flex items-center justify-between gap-sm">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface-subtle text-primary">
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  graphic_eq
                </span>
              </span>
              <span className="font-label text-label-sm text-on-warning-container bg-warning-container px-sm py-xs rounded-full">
                Vowel Fix
              </span>
            </div>
            <div className="flex flex-col gap-xs">
              <h2 className="font-title text-title-lg text-on-surface">Shadowing Studio</h2>
              <p className="font-body text-body-sm text-on-surface-secondary text-pretty">
                Listen to model sentences and practise rhythm, stress, and vowel contrasts aloud.
                Recording and pronunciation scoring are coming soon.
              </p>
            </div>
          </div>

          <footer className="flex items-center justify-between gap-md pt-md border-t border-border">
            <span className="font-label text-label-sm text-on-surface-secondary">5-min drills</span>
            <button
              type="button"
              disabled
              aria-describedby="studio-availability"
              className="ui-button px-md py-sm rounded bg-surface border border-border text-on-surface font-label text-label-md hover:bg-surface-subtle shrink-0 whitespace-nowrap"
            >
              Start Drill
            </button>
          </footer>
        </article>

        {/* 5. Brainstorm Assistant */}
        <article className="ui-surface md:col-span-2 xl:col-span-12 2xl:col-span-4 bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col justify-between gap-lg h-full">
          <div className="flex flex-col gap-md">
            <div className="flex items-center justify-between gap-sm">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface-subtle text-primary">
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  lightbulb
                </span>
              </span>
              <span className="font-label text-label-sm text-on-surface-secondary">
                Pre-writing
              </span>
            </div>
            <div className="flex flex-col gap-xs">
              <h2 className="font-title text-title-lg text-on-surface">Brainstorm Assistant</h2>
              <p className="font-body text-body-sm text-on-surface-secondary text-pretty">
                Turn blank-page freeze into clear Task 2 arguments, counterpoints, and paragraph
                outlines in 3 minutes.
              </p>
            </div>
          </div>

          <footer className="flex items-center justify-between gap-md pt-md border-t border-border">
            <span className="font-label text-label-sm text-on-surface-secondary">
              Outline builder
            </span>
            <button
              type="button"
              onClick={() => launchStudio("Brainstorm Assistant")}
              className="ui-button px-md py-sm rounded bg-surface border border-border text-on-surface font-label text-label-md hover:bg-surface-subtle shrink-0 whitespace-nowrap"
            >
              Brainstorm
            </button>
          </footer>
        </article>
      </section>

      <p id="studio-availability" role="note">
        Roleplay and audio shadowing are unavailable. They are planned for M10.
      </p>
      {/* Selected Studio Quick-Launch Banner */}
      <section className="ui-surface bg-surface border border-border rounded-lg p-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-md">
        <div className="flex items-center gap-md">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-ai-container text-on-ai-container shrink-0">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              play_circle
            </span>
          </span>
          <div className="flex flex-col">
            <span className="font-title text-title-md text-on-surface">
              Ready: {selectedAIStudio}
            </span>
            <span className="font-body text-body-sm text-on-surface-secondary">
              {activeCfg.subtitle}
            </span>
          </div>
        </div>
        <button
          type="button"
          disabled={["AI Roleplay", "Shadowing Studio"].includes(selectedAIStudio)}
          onClick={() => launchStudio(selectedAIStudio)}
          className="ui-button px-lg py-sm rounded bg-primary text-on-primary font-label text-label-lg hover:opacity-95 shrink-0 whitespace-nowrap"
        >
          Launch Workspace
        </button>
      </section>
    </AppShell>
  );
}
