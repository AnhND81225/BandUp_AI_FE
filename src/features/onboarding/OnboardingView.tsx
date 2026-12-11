import { useState } from "react";
import { useAppStore } from "../../store/useAppStore";

const STEP_LABELS = [
  "1. English level",
  "2. Target band",
  "3. Study time",
  "4. Exam date",
  "5. Interests",
];

const LEVEL_OPTIONS = [
  {
    title: "Intermediate (B1)",
    desc: "Est. Band 5.0–5.5 · Everyday topics, building fluency",
  },
  {
    title: "Upper-Intermediate (B2)",
    desc: "Est. Band 6.0–6.5 · Comfortable in most discussions",
  },
  {
    title: "Advanced (C1)",
    desc: "Est. Band 7.0–7.5 · Nuanced academic & work English",
  },
  {
    title: "Not sure yet",
    desc: "Let the adaptive diagnostic measure my baseline",
  },
];

const BAND_OPTIONS = [
  { band: "Band 6.5", num: "6.5", desc: "Competent" },
  { band: "Band 7.0", num: "7.0", desc: "Good User" },
  { band: "Band 7.5", num: "7.5", desc: "Postgrad / Pro" },
  { band: "Band 8.0+", num: "8.0+", desc: "Very Good" },
];

const TIME_OPTIONS = [
  { time: "5 min / day", desc: "Micro-drills & Mistake DNA flashcards" },
  { time: "15 min / day", desc: "Focused skill session + AI feedback" },
  { time: "30 min / day", desc: "Balanced Writing & Speaking practice" },
  { time: "60 min / day", desc: "Intensive multi-skill + timed blocks" },
];

const EXAM_PRESETS = ["In 3–4 weeks", "In 2 months", "In 3+ months", "Not booked yet"];

const INTEREST_TOPICS = [
  "Technology & AI",
  "Urban Design",
  "Business & Economics",
  "Environment & Climate",
  "Psychology & Health",
  "Arts & Media",
  "Education & Society",
];

export function OnboardingView() {
  const { profile, updateProfile, completeOnboarding, skipOnboarding, navigate } = useAppStore();
  const [step, setStep] = useState(1);
  const [dateLabel, setDateLabel] = useState(profile.examDate || "Not booked yet");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nextLabels: Record<number, string> = {
    1: "Next Step",
    2: "Next Step",
    3: "Next Step",
    4: "Next Step",
    5: "Start Diagnostic",
  };

  const toggleInterest = (topic: string) => {
    const exists = profile.interests.includes(topic);
    const updated = exists
      ? profile.interests.filter((t) => t !== topic)
      : [...profile.interests, topic];
    updateProfile({ interests: updated });
  };

  const handleNext = async () => {
    if (step < 5) {
      setStep((s) => s + 1);
    } else {
      setSaving(true);
      setError(null);
      try {
        await completeOnboarding();
        navigate("diagnostic");
      } catch (error) {
        setError(error instanceof Error ? error.message : "Unable to save onboarding.");
      } finally {
        setSaving(false);
      }
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface">
      {/* Minimal Onboarding Header */}
      <header className="ui-onboarding-header sticky top-0 z-20 bg-surface border-b border-border px-lg md:px-2xl py-md flex items-center justify-between gap-md">
        <div className="flex items-center gap-md">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-primary text-on-primary shrink-0">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              trending_up
            </span>
          </span>
          <div className="flex flex-col">
            <span className="font-headline text-title-md text-on-surface leading-tight">
              BandUp AI
            </span>
            <span className="font-label text-label-sm text-on-surface-secondary">
              Personalize your study plan
            </span>
          </div>
        </div>

        <div className="flex items-center gap-md">
          <span className="font-label text-label-md text-on-surface-secondary tabular-nums">
            Step {step} of 5
          </span>
          <button
            type="button"
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              setError(null);
              try {
                await skipOnboarding();
                navigate("today");
              } catch (error) {
                setError(error instanceof Error ? error.message : "Unable to skip setup.");
              } finally {
                setSaving(false);
              }
            }}
            className="ui-button shrink-0 px-md py-sm rounded text-on-surface-secondary hover:bg-surface-subtle hover:text-on-surface font-label text-label-lg transition-colors duration-150 whitespace-nowrap"
          >
            Skip setup
          </button>
        </div>
      </header>

      <main
        className="flex-1 w-full max-w-6xl mx-auto p-lg md:p-2xl flex flex-col justify-center gap-xl"
        aria-busy={saving}
      >
        {error ? <p role="alert">{error}</p> : null}
        {/* Progress Step Bar */}
        <nav aria-label="Onboarding steps" className="flex flex-col gap-sm">
          <div className="grid grid-cols-5 gap-sm">
            {[1, 2, 3, 4, 5].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStep(s)}
                aria-label={STEP_LABELS[s - 1]}
                className={`h-2 rounded-full transition-colors duration-150 ${
                  s <= step ? "bg-primary" : "bg-border"
                }`}
              />
            ))}
          </div>
          <div className="hidden sm:grid grid-cols-5 gap-sm">
            {STEP_LABELS.map((label, idx) => (
              <span
                key={label}
                className={`font-label text-label-sm ${
                  idx + 1 === step ? "text-primary" : "text-on-surface-secondary"
                }`}
              >
                {label}
              </span>
            ))}
          </div>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl items-start">
          {/* Active Step Form Card */}
          <section className="ui-surface lg:col-span-8 bg-surface border border-border rounded-lg p-xl md:p-2xl shadow-sm flex flex-col justify-between gap-xl min-h-[460px]">
            {step === 1 ? (
              <div className="flex flex-col gap-xl">
                <div className="flex flex-col gap-sm">
                  <span className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-ai-container text-on-ai-container font-label text-label-md w-fit">
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      auto_awesome
                    </span>
                    <span>Baseline Calibration</span>
                  </span>
                  <h1 className="font-headline text-headline-lg text-on-surface text-balance">
                    Where is your English right now?
                  </h1>
                  <p className="font-body text-body-md text-on-surface-secondary text-pretty max-w-prose">
                    Pick the level that feels closest today. You can fine-tune this with a 5-minute
                    diagnostic right after.
                  </p>
                </div>

                <div
                  className="grid grid-cols-1 sm:grid-cols-2 gap-md"
                  role="radiogroup"
                  aria-label="Current English level"
                >
                  {LEVEL_OPTIONS.map((opt) => {
                    const selected = profile.currentLevel === opt.title;
                    return (
                      <button
                        key={opt.title}
                        type="button"
                        onClick={() => updateProfile({ currentLevel: opt.title })}
                        className={`ui-button text-left p-lg rounded-md transition-colors duration-150 flex flex-col gap-xs ${
                          selected
                            ? "border-2 border-primary bg-primary-container"
                            : "border border-border bg-surface hover:border-primary"
                        }`}
                      >
                        <span
                          className={`font-title text-title-md ${
                            selected ? "text-on-primary-container" : "text-on-surface"
                          }`}
                        >
                          {opt.title}
                        </span>
                        <span
                          className={`font-body text-body-sm ${
                            selected ? "text-on-surface" : "text-on-surface-secondary"
                          }`}
                        >
                          {opt.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="flex flex-col gap-xl">
                <div className="flex flex-col gap-sm">
                  <span className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-primary-container text-on-primary-container font-label text-label-md w-fit">
                    Goal Setting
                  </span>
                  <h1 className="font-headline text-headline-lg text-on-surface text-balance">
                    What is your target IELTS band?
                  </h1>
                  <p className="font-body text-body-md text-on-surface-secondary text-pretty max-w-prose">
                    Choose your exam track and target score so we weight Writing, Speaking, Reading,
                    and Listening accordingly.
                  </p>
                </div>

                <div className="ui-panel inline-flex items-center gap-xs p-xs rounded-md bg-surface-subtle border border-border w-fit">
                  {(["Academic", "General Training"] as const).map((track) => {
                    const active = profile.examTrack === track;
                    return (
                      <button
                        key={track}
                        type="button"
                        onClick={() => updateProfile({ examTrack: track })}
                        className={`ui-button px-lg py-sm rounded-sm font-label text-label-lg whitespace-nowrap ${
                          active
                            ? "bg-surface text-primary shadow-sm"
                            : "text-on-surface-secondary hover:text-on-surface"
                        }`}
                      >
                        {track === "Academic" ? "IELTS Academic" : "General Training"}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-md">
                  {BAND_OPTIONS.map((b) => {
                    const active = profile.targetBand === b.band;
                    return (
                      <button
                        key={b.band}
                        type="button"
                        onClick={() => updateProfile({ targetBand: b.band })}
                        className={`ui-button p-lg rounded-md text-center flex flex-col gap-xs ${
                          active
                            ? "border-2 border-primary bg-primary-container"
                            : "border border-border bg-surface hover:border-primary"
                        }`}
                      >
                        <span
                          className={`font-headline text-headline-md tabular-nums ${
                            active ? "text-on-primary-container" : "text-on-surface"
                          }`}
                        >
                          {b.num}
                        </span>
                        <span
                          className={`font-body text-body-sm ${
                            active ? "text-on-surface" : "text-on-surface-secondary"
                          }`}
                        >
                          {b.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="flex flex-col gap-xl">
                <div className="flex flex-col gap-sm">
                  <span className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-primary-container text-on-primary-container font-label text-label-md w-fit">
                    Daily Rhythm
                  </span>
                  <h1 className="font-headline text-headline-lg text-on-surface text-balance">
                    How much time can you study most days?
                  </h1>
                  <p className="font-body text-body-md text-on-surface-secondary text-pretty max-w-prose">
                    Consistency beats cramming. You can always switch between 5, 15, 30, or
                    60-minute sessions on your Learning Journey.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
                  {TIME_OPTIONS.map((t) => {
                    const active = profile.dailyCommitment === t.time;
                    return (
                      <button
                        key={t.time}
                        type="button"
                        onClick={() => updateProfile({ dailyCommitment: t.time })}
                        className={`ui-button text-left p-lg rounded-md flex flex-col gap-xs ${
                          active
                            ? "border-2 border-primary bg-primary-container"
                            : "border border-border bg-surface hover:border-primary"
                        }`}
                      >
                        <span
                          className={`font-title text-title-md tabular-nums ${
                            active ? "text-on-primary-container" : "text-on-surface"
                          }`}
                        >
                          {t.time}
                        </span>
                        <span
                          className={`font-body text-body-sm ${
                            active ? "text-on-surface" : "text-on-surface-secondary"
                          }`}
                        >
                          {t.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {step === 4 ? (
              <div className="flex flex-col gap-xl">
                <div className="flex flex-col gap-sm">
                  <span className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-primary-container text-on-primary-container font-label text-label-md w-fit">
                    Timeline
                  </span>
                  <h1 className="font-headline text-headline-lg text-on-surface text-balance">
                    When is your target exam date?
                  </h1>
                  <p className="font-body text-body-md text-on-surface-secondary text-pretty max-w-prose">
                    We pace your mock exams and skill-tree milestones around your test date.
                  </p>
                </div>

                <div className="flex flex-col gap-lg">
                  <div className="flex flex-col gap-xs max-w-(--container-xs)">
                    <label
                      htmlFor="exam-date-input"
                      className="font-label text-label-md text-on-surface"
                    >
                      Select exam date
                    </label>
                    <input
                      id="exam-date-input"
                      type="date"
                      value={profile.examDate}
                      onChange={(e) => {
                        updateProfile({ examDate: e.target.value });
                        setDateLabel(e.target.value || "Flexible");
                      }}
                      className="ui-control rounded border border-border bg-surface px-md py-sm font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary tabular-nums"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-sm">
                    {EXAM_PRESETS.map((preset) => {
                      const active = dateLabel === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            setDateLabel(preset);
                            if (preset === "Not booked yet") {
                              updateProfile({ examDate: "" });
                              return;
                            }
                            const date = new Date();
                            if (preset === "In 3–4 weeks") date.setDate(date.getDate() + 28);
                            else
                              date.setMonth(date.getMonth() + (preset === "In 2 months" ? 2 : 3));
                            const local = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
                            updateProfile({ examDate: local });
                          }}
                          className={`ui-button px-md py-sm rounded-full font-label text-label-md whitespace-nowrap ${
                            active
                              ? "border border-primary bg-primary-container text-on-primary-container"
                              : "border border-border bg-surface text-on-surface-secondary hover:text-on-surface"
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : null}

            {step === 5 ? (
              <div className="flex flex-col gap-xl">
                <div className="flex flex-col gap-sm">
                  <span className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-ai-container text-on-ai-container font-label text-label-md w-fit">
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      auto_awesome
                    </span>
                    <span>Adaptive Topics</span>
                  </span>
                  <h1 className="font-headline text-headline-lg text-on-surface text-balance">
                    Pick 2–4 topics you actually enjoy
                  </h1>
                  <p className="font-body text-body-md text-on-surface-secondary text-pretty max-w-prose">
                    We tailor your Reading passages, Speaking Part 2 prompts, and vocabulary
                    examples to your interests.
                  </p>
                </div>

                <div className="flex flex-wrap gap-md">
                  {INTEREST_TOPICS.map((topic) => {
                    const active = profile.interests.includes(topic);
                    return (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => toggleInterest(topic)}
                        className={`ui-button px-lg py-sm rounded-full font-label text-label-lg whitespace-nowrap ${
                          active
                            ? "border-2 border-primary bg-primary-container text-on-primary-container"
                            : "border border-border bg-surface text-on-surface hover:border-primary"
                        }`}
                      >
                        {topic}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <footer className="flex items-center justify-between gap-md pt-lg border-t border-border">
              <button
                type="button"
                disabled={step === 1}
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                className={`ui-button inline-flex items-center gap-sm px-lg py-md rounded border border-border text-on-surface font-label text-label-lg transition-colors duration-150 shrink-0 whitespace-nowrap ${
                  step === 1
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
                disabled={saving}
                onClick={handleNext}
                className="ui-button inline-flex items-center gap-sm px-xl py-md rounded bg-primary text-on-primary font-label text-label-lg hover:opacity-95 transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 shrink-0 whitespace-nowrap"
              >
                <span>{nextLabels[step]}</span>
                <span
                  className="ui-arrow-island material-symbols-outlined text-[18px]"
                  aria-hidden="true"
                >
                  arrow_forward
                </span>
              </button>
            </footer>
          </section>

          {/* Live Learning Profile Preview */}
          <aside className="ui-surface lg:col-span-4 bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col gap-lg">
            <div className="flex items-center gap-sm">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-ai-container text-on-ai-container">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  auto_awesome
                </span>
              </span>
              <div className="flex flex-col">
                <h2 className="font-title text-title-md text-on-surface">Your Learning Profile</h2>
                <span className="font-label text-label-sm text-on-surface-secondary">
                  Updates live as you choose
                </span>
              </div>
            </div>

            <dl className="flex flex-col gap-md pt-sm border-t border-border">
              <div className="flex items-start justify-between gap-md">
                <dt className="font-body text-body-sm text-on-surface-secondary">Current level</dt>
                <dd className="font-label text-label-md text-on-surface text-right">
                  {profile.currentLevel}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-md">
                <dt className="font-body text-body-sm text-on-surface-secondary">Exam goal</dt>
                <dd className="font-label text-label-md text-primary text-right tabular-nums">
                  {profile.examTrack} · {profile.targetBand}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-md">
                <dt className="font-body text-body-sm text-on-surface-secondary">
                  Daily commitment
                </dt>
                <dd className="font-label text-label-md text-on-surface text-right tabular-nums">
                  {profile.dailyCommitment}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-md">
                <dt className="font-body text-body-sm text-on-surface-secondary">Timeline</dt>
                <dd className="font-label text-label-md text-on-surface text-right tabular-nums">
                  {dateLabel}
                </dd>
              </div>
              <div className="flex flex-col gap-xs pt-xs border-t border-border">
                <dt className="font-body text-body-sm text-on-surface-secondary">Focus topics</dt>
                <dd className="flex flex-wrap gap-xs">
                  {profile.interests.length > 0 ? (
                    profile.interests.map((item) => (
                      <span
                        key={item}
                        className="px-sm py-xs rounded-full bg-surface-subtle font-label text-label-sm text-on-surface"
                      >
                        {item}
                      </span>
                    ))
                  ) : (
                    <span className="font-body text-body-sm text-on-surface-secondary">
                      None selected yet
                    </span>
                  )}
                </dd>
              </div>
            </dl>

            <div className="ui-panel p-md rounded-md bg-background border border-border flex flex-col gap-xs">
              <span className="font-label text-label-md text-on-surface">Next up after setup</span>
              <p className="font-body text-body-sm text-on-surface-secondary text-pretty">
                Diagnostic practice measures only supported, reviewed sub-skills. An overall IELTS
                baseline has not been assessed.
              </p>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
