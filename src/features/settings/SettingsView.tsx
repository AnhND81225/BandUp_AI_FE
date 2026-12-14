import { PrivacyPanel } from "./PrivacyPanel";
import { SettingsSurface, SettingsArrow } from "./SettingsSurface";
import "./settings.css";
import { useEffect, useState } from "react";
import { AppShell } from "../../components/layout/AppShell";
import { useAppStore } from "../../store/useAppStore";

const LEVELS = ["Not sure yet", "Intermediate (B1)", "Upper-Intermediate (B2)", "Advanced (C1)"];

const TARGET_BANDS = Array.from({ length: 19 }, (_, i) => `Band ${(i / 2).toFixed(1)}`);
const COMMITMENTS = ["5 min / day", "15 min / day", "30 min / day", "60 min / day"];

export function SettingsView() {
  const {
    profile,
    saveProfile,
    logout,
    importLegacyProfile,
    examDateStatus,
    navigate,
    coachOpen,
    setCoachOpen,
  } = useAppStore();

  const [name, setName] = useState(profile.name);
  const [currentLevel, setCurrentLevel] = useState(profile.currentLevel);
  const [examTrack, setExamTrack] = useState<"Academic" | "General Training">(profile.examTrack);
  const [targetBand, setTargetBand] = useState(profile.targetBand);
  const [dailyCommitment, setDailyCommitment] = useState(profile.dailyCommitment);
  const [examDate, setExamDate] = useState(profile.examDate);
  const [officialScore, setOfficialScore] = useState(profile.officialScore);
  const [importConsent, setImportConsent] = useState(false);
  const [importNotice, setImportNotice] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setName(profile.name);
    setCurrentLevel(profile.currentLevel);
    setExamTrack(profile.examTrack);
    setTargetBand(profile.targetBand);
    setDailyCommitment(profile.dailyCommitment);
    setExamDate(profile.examDate);
    setOfficialScore(profile.officialScore);
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    setSaving(true);
    setSavedNotice(false);
    setError(null);
    try {
      await saveProfile({
        name: name.trim(),
        currentLevel,
        examTrack,
        targetBand,
        dailyCommitment,
        examDate,
        officialScore: officialScore.trim() || "None recorded",
      });
      setSavedNotice(true);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to save preferences.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      coachContext="Settings"
      coachInsightTitle="Study cadence"
      coachInsightBody="Keeping your target band and daily commitment realistic ensures Learning Journey surfaces micro-drills you can finish in one sitting."
      coachPlaceholder="e.g., Should I pick Academic or General?"
      coachInputLabel="Ask about your study plan"
    >
      <div className="settings-page">
        <header className="settings-heading">
          <div>
            <span className="settings-eyebrow">Your workspace · Settings</span>
            <h1>Profile &amp; Study Settings</h1>
            <p>
              A study routine that fits your life. Fine-tune your goals, preferences and account.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCoachOpen(!coachOpen)}
            aria-expanded={coachOpen}
            className="settings-button settings-button-quiet hidden lg:inline-flex shrink-0"
          >
            AI Coach <SettingsArrow />
          </button>
        </header>

        <div className="settings-grid">
          <SettingsSurface>
            <form onSubmit={handleSave} aria-label="Learning preferences" aria-busy={saving}>
              <div className="settings-section-heading">
                <span className="settings-step" aria-hidden="true">
                  01
                </span>
                <div>
                  <h2>Learning preferences</h2>
                  <p>Your goals. Your pace.</p>
                </div>
              </div>
              <div className="settings-fields">
                <div className="settings-field">
                  <label htmlFor="set-name">Learner Name</label>
                  <input
                    id="set-name"
                    type="text"
                    disabled={saving}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>

                <div className="settings-field">
                  <label htmlFor="set-level">Current CEFR Level</label>
                  <select
                    disabled={saving}
                    id="set-level"
                    value={currentLevel}
                    onChange={(e) => setCurrentLevel(e.target.value)}
                  >
                    {LEVELS.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="settings-field">
                  <label htmlFor="set-track">IELTS Exam Track</label>
                  <select
                    disabled={saving}
                    id="set-track"
                    value={examTrack}
                    onChange={(e) =>
                      setExamTrack(e.target.value as "Academic" | "General Training")
                    }
                  >
                    <option value="Academic">Academic</option>
                    <option value="General Training">General Training</option>
                  </select>
                </div>

                <div className="settings-field">
                  <label htmlFor="set-target">Target Band</label>
                  <select
                    disabled={saving}
                    id="set-target"
                    value={targetBand}
                    onChange={(e) => setTargetBand(e.target.value)}
                  >
                    {TARGET_BANDS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="settings-field">
                  <label htmlFor="set-commit">Daily Commitment</label>
                  <select
                    disabled={saving}
                    id="set-commit"
                    value={dailyCommitment}
                    onChange={(e) => setDailyCommitment(e.target.value)}
                  >
                    {COMMITMENTS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="settings-field">
                  <label htmlFor="set-date">Target Exam Date</label>
                  <input
                    id="set-date"
                    type="date"
                    disabled={saving}
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                  />
                </div>

                <div className="settings-field settings-field-wide">
                  <label htmlFor="set-official">
                    Official IELTS Score (self-reported, optional)
                  </label>
                  <input
                    id="set-official"
                    type="text"
                    disabled={saving}
                    value={officialScore}
                    onChange={(e) => setOfficialScore(e.target.value)}
                    placeholder="None recorded"
                  />
                </div>
              </div>
              {error ? (
                <p role="alert" className="settings-message settings-message-error">
                  {error}
                </p>
              ) : null}
              <div className="settings-actions settings-form-footer">
                {savedNotice ? (
                  <span role="status" className="settings-muted">
                    Preferences saved
                  </span>
                ) : (
                  <span className="settings-muted">
                    Preferences are saved securely to your account.
                  </span>
                )}
                <button
                  type="submit"
                  disabled={saving}
                  className="settings-button settings-button-primary"
                >
                  {saving ? "Saving…" : "Save Changes"} <SettingsArrow />
                </button>
              </div>
            </form>
          </SettingsSurface>
          <SettingsSurface>
            <div className="settings-section-heading">
              <span className="settings-step" aria-hidden="true">
                02
              </span>
              <div>
                <h2>Study setup</h2>
                <p>Make room for your next step.</p>
              </div>
            </div>
            <div className="settings-callout">
              <strong>
                {examDateStatus === "EXPIRED"
                  ? "Time for a new target"
                  : examDateStatus === "NOT_BOOKED"
                    ? "No exam date? No rush."
                    : "Your exam is scheduled"}
              </strong>
              <p>
                {examDateStatus === "EXPIRED"
                  ? "Your saved exam date has passed. Update it or clear it when ready."
                  : examDateStatus === "NOT_BOOKED"
                    ? "Set a date when you are ready. You can keep learning in the meantime."
                    : "Keep your study preferences aligned with the time you have."}
              </p>
            </div>
            <p className="settings-muted">
              Revisit your goals or check your skills with an available reviewed diagnostic.
            </p>
            <button
              type="button"
              onClick={() => navigate("onboarding")}
              className="settings-link-row"
            >
              <span>Open Onboarding Wizard</span>
              <SettingsArrow />
            </button>
            <button
              type="button"
              onClick={() => navigate("diagnostic")}
              className="settings-link-row"
            >
              <span>Retake Adaptive Diagnostic</span>
              <SettingsArrow />
            </button>
          </SettingsSurface>
        </div>

        <SettingsSurface>
          <div className="settings-section-heading">
            <span className="settings-step" aria-hidden="true">
              03
            </span>
            <div>
              <h2>Account &amp; access</h2>
              <p>A few essentials, all in one place.</p>
            </div>
          </div>
          <div className="settings-account-grid">
            <div>
              <p className="settings-muted">
                Manage your password securely, or sign out of this device.
              </p>
              <div className="settings-actions mt-5">
                <a
                  className="ui-button settings-button settings-button-quiet"
                  href="/oauth2/authorization/bandup?action=password"
                >
                  Change password securely <SettingsArrow />
                </a>
                <button
                  type="button"
                  className="settings-button settings-button-quiet"
                  onClick={() => {
                    void logout().catch((error) => setError(error.message));
                  }}
                >
                  Sign out
                </button>
              </div>
            </div>
            <details className="settings-import">
              <summary>Import an old profile from this browser</summary>
              <fieldset disabled={saving}>
                <p className="settings-muted">
                  Import editable preferences and your self-reported score. Progress, estimated
                  scores, roles and drafts are excluded. The original stays in this browser.
                </p>
                <label className="settings-consent">
                  <input
                    type="checkbox"
                    checked={importConsent}
                    onChange={(e) => setImportConsent(e.target.checked)}
                  />
                  <span>
                    I confirm this browser profile belongs to me and consent to import it into this
                    account.
                  </span>
                </label>
                <div className="settings-actions">
                  <button
                    type="button"
                    className="settings-button"
                    disabled={!importConsent || saving}
                    onClick={async () => {
                      setSaving(true);
                      setError(null);
                      setImportNotice("");
                      try {
                        await importLegacyProfile();
                        setImportNotice(
                          "Import recorded. The account preferences are shown above.",
                        );
                      } catch (error) {
                        setError(
                          error instanceof Error ? error.message : "Unable to import preferences.",
                        );
                      } finally {
                        setSaving(false);
                      }
                    }}
                  >
                    Import preferences <SettingsArrow />
                  </button>
                </div>
                <p role="status" className="settings-muted">
                  {importNotice}
                </p>
              </fieldset>
            </details>
          </div>
        </SettingsSurface>
        <PrivacyPanel />
      </div>
    </AppShell>
  );
}
