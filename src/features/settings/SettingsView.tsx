import { useState } from "react";
import { AppShell } from "../../components/layout/AppShell";
import { useAppStore } from "../../store/useAppStore";

const LEVELS = [
  "Intermediate (B1)",
  "Upper-Intermediate (B2)",
  "Advanced (C1)",
];

const TARGET_BANDS = ["Band 6.5", "Band 7.0", "Band 7.5", "Band 8.0", "Band 8.5"];
const COMMITMENTS = ["5 min / day", "15 min / day", "30 min / day", "60 min / day"];

export function SettingsView() {
  const { profile, saveProfile, logout, navigate, coachOpen, setCoachOpen } = useAppStore();

  const [name, setName] = useState(profile.name);
  const [currentLevel, setCurrentLevel] = useState(profile.currentLevel);
  const [examTrack, setExamTrack] = useState<"Academic" | "General Training">(
    profile.examTrack
  );
  const [targetBand, setTargetBand] = useState(profile.targetBand);
  const [dailyCommitment, setDailyCommitment] = useState(profile.dailyCommitment);
  const [examDate, setExamDate] = useState(profile.examDate);
  const [officialScore, setOfficialScore] = useState(profile.officialScore);
  const [savedNotice, setSavedNotice] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetMs = new Date(examDate).getTime();
    const days = Number.isFinite(targetMs)
      ? Math.max(1, Math.ceil((targetMs - Date.now()) / (1000 * 60 * 60 * 24)))
      : profile.daysUntilExam;

    setSaving(true); setSavedNotice(false); setError(null);
    try { await saveProfile({
      name: name.trim(),
      currentLevel,
      examTrack,
      targetBand,
      dailyCommitment,
      examDate,
      daysUntilExam: days,
      officialScore: officialScore.trim() || "None recorded",
    });
    setSavedNotice(true);
    } catch (error) { setError(error instanceof Error ? error.message : "Unable to save preferences."); }
    finally { setSaving(false); }
  };

  return (
    <AppShell
      coachContext="Settings"
      coachInsightTitle="Study cadence"
      coachInsightBody="Keeping your target band and daily commitment realistic ensures Today Dashboard surfaces micro-drills you can finish in one sitting."
      coachPlaceholder="e.g., Should I pick Academic or General?"
      coachInputLabel="Ask about your study plan"
    >
      <section className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <h1 className="font-headline text-headline-lg text-on-surface text-balance">
            Profile &amp; Study Settings
          </h1>
          <p className="font-body text-body-md text-on-surface-secondary text-pretty max-w-prose">
            Adjust your IELTS exam track, target band score, daily commitment, or re-run onboarding and diagnostic checks.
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

      <section className="grid grid-cols-1 xl:grid-cols-12 gap-xl items-start">
        <form
          onSubmit={handleSave}
          className="xl:col-span-8 bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col gap-lg"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-lg">
            <div className="flex flex-col gap-xs">
              <label htmlFor="set-name" className="font-label text-label-md text-on-surface">
                Learner Name
              </label>
              <input
                id="set-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded border border-border bg-background px-md py-sm font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-xs">
              <label htmlFor="set-level" className="font-label text-label-md text-on-surface">
                Current CEFR Level
              </label>
              <select
                id="set-level"
                value={currentLevel}
                onChange={(e) => setCurrentLevel(e.target.value)}
                className="rounded border border-border bg-background px-md py-sm font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
              >
                {LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-xs">
              <label htmlFor="set-track" className="font-label text-label-md text-on-surface">
                IELTS Exam Track
              </label>
              <select
                id="set-track"
                value={examTrack}
                onChange={(e) =>
                  setExamTrack(e.target.value as "Academic" | "General Training")
                }
                className="rounded border border-border bg-background px-md py-sm font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
              >
                <option value="Academic">Academic</option>
                <option value="General Training">General Training</option>
              </select>
            </div>

            <div className="flex flex-col gap-xs">
              <label htmlFor="set-target" className="font-label text-label-md text-on-surface">
                Target Band
              </label>
              <select
                id="set-target"
                value={targetBand}
                onChange={(e) => setTargetBand(e.target.value)}
                className="rounded border border-border bg-background px-md py-sm font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
              >
                {TARGET_BANDS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-xs">
              <label htmlFor="set-commit" className="font-label text-label-md text-on-surface">
                Daily Commitment
              </label>
              <select
                id="set-commit"
                value={dailyCommitment}
                onChange={(e) => setDailyCommitment(e.target.value)}
                className="rounded border border-border bg-background px-md py-sm font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
              >
                {COMMITMENTS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-xs">
              <label htmlFor="set-date" className="font-label text-label-md text-on-surface">
                Target Exam Date
              </label>
              <input
                id="set-date"
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="rounded border border-border bg-background px-md py-sm font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col gap-xs">
            <label htmlFor="set-official" className="font-label text-label-md text-on-surface">
              Official IELTS Score (Optional)
            </label>
            <input
              id="set-official"
              type="text"
              value={officialScore}
              onChange={(e) => setOfficialScore(e.target.value)}
              placeholder="None recorded"
              className="rounded border border-border bg-background px-md py-sm font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
            />
          </div>

          {error ? <p role="alert">{error}</p> : null}
          <div className="flex flex-wrap items-center justify-between gap-md pt-md border-t border-border">
            {savedNotice ? (
              <span className="px-md py-xs rounded-full bg-success-container text-on-success-container font-label text-label-sm">
                Preferences saved
              </span>
            ) : (
              <span className="font-body text-body-sm text-on-surface-secondary">
                Preferences are saved securely to your account.
              </span>
            )}
            <button
              type="submit"
              disabled={saving}
              className="px-xl py-sm rounded bg-primary text-on-primary font-label text-label-lg hover:opacity-95 whitespace-nowrap shrink-0"
            >
              {saving ? "Saving…" : "Save Changes"}
            </button>
          </div>
        </form>

        <aside className="xl:col-span-4 bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col gap-md">
          <button type="button" onClick={() => { void logout().catch(error => setError(error.message)); }}>Sign out</button>
          <h2 className="font-title text-title-lg text-on-surface">
            Setup &amp; Calibration
          </h2>
          <p className="font-body text-body-sm text-on-surface-secondary">
            Revisit your personalized study setup or re-calibrate your starting band estimates anytime.
          </p>
          <button
            type="button"
            onClick={() => navigate("onboarding")}
            className="w-full py-sm px-md rounded border border-border bg-surface text-on-surface font-label text-label-md hover:bg-surface-subtle text-left flex items-center justify-between gap-sm"
          >
            <span>Open Onboarding Wizard</span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_forward
            </span>
          </button>
          <button
            type="button"
            onClick={() => navigate("diagnostic")}
            className="w-full py-sm px-md rounded bg-primary-container text-on-primary-container font-label text-label-md hover:opacity-90 text-left flex items-center justify-between gap-sm"
          >
            <span>Retake Adaptive Diagnostic</span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </aside>
      </section>
    </AppShell>
  );
}
