import { tr } from "../../i18n";
import { LanguagePicker } from "../../components/common/LanguagePicker";
import { ActionPillButton } from "../../components/common/ActionPillButton";
import { StudyReminder } from "./StudyReminder";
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
      coachInsightTitle={tr("Study cadence")}
      coachInsightBody={tr(
        "Keeping your target band and daily commitment realistic ensures Learning Journey surfaces micro-drills you can finish in one sitting.",
      )}
    >
      <div className="settings-page">
        <header className="settings-heading">
          <h1 aria-label={tr("Profile & Study Settings")}>{tr("Settings")}</h1>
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
            <form onSubmit={handleSave} aria-label={tr("Learning preferences")} aria-busy={saving}>
              <div className="settings-section-heading">
                <span className="settings-step" aria-hidden="true">
                  01
                </span>
                <h2>{tr("Learning preferences")}</h2>
              </div>
              <div className="settings-fields">
                <div className="settings-field">
                  <label htmlFor="set-name">{tr("Learner Name")}</label>
                  <input
                    id="set-name"
                    type="text"
                    disabled={saving}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>

                <div className="settings-field">
                  <label htmlFor="set-level">{tr("Current CEFR Level")}</label>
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
                  <label htmlFor="set-track">{tr("IELTS Exam Track")}</label>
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
                  <label htmlFor="set-target">{tr("Target Band")}</label>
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
                  <label htmlFor="set-commit">{tr("Daily Commitment")}</label>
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
                  <label htmlFor="set-date">{tr("Target Exam Date")}</label>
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
                    {tr("Official IELTS Score (self-reported, optional)")}
                  </label>
                  <input
                    id="set-official"
                    type="text"
                    disabled={saving}
                    value={officialScore}
                    onChange={(e) => setOfficialScore(e.target.value)}
                    placeholder={tr("None recorded")}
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
                    {tr("Preferences saved")}
                  </span>
                ) : (
                  <span className="settings-muted">
                    {tr("Preferences are saved securely to your account.")}
                  </span>
                )}
                <ActionPillButton type="submit" loading={saving}>
                  {saving ? tr("Saving…") : tr("Save Changes")}
                </ActionPillButton>
              </div>
            </form>
          </SettingsSurface>
          <SettingsSurface>
            <div className="settings-section-heading">
              <span className="settings-step" aria-hidden="true">
                02
              </span>
              <h2>{tr("Study setup")}</h2>
            </div>
            <div className="settings-callout">
              {examDateStatus === "EXPIRED"
                ? "Your exam date has passed. Update or clear it."
                : examDateStatus === "NOT_BOOKED"
                  ? "No exam date set. You can add one later."
                  : "Your exam date is set."}
            </div>
            <button
              type="button"
              onClick={() => navigate("onboarding")}
              className="settings-link-row"
            >
              <span>{tr("Open Onboarding Wizard")}</span>
              <SettingsArrow />
            </button>
            <button
              type="button"
              onClick={() => navigate("diagnostic")}
              className="settings-link-row"
            >
              <span>{tr("Retake Adaptive Diagnostic")}</span>
              <SettingsArrow />
            </button>
          </SettingsSurface>
        </div>

        <SettingsSurface>
          <div className="ui-section-head">
            <h2>{tr("Language")}</h2>
            <LanguagePicker />
          </div>
        </SettingsSurface>
        <StudyReminder />
        <SettingsSurface>
          <div className="settings-section-heading">
            <span className="settings-step" aria-hidden="true">
              03
            </span>
            <h2>{tr("Account & access")}</h2>
          </div>
          <div className="settings-account-grid">
            <div className="settings-actions self-start">
              <a
                className="ui-button settings-button settings-button-quiet"
                href="/oauth2/authorization/bandup?action=password"
              >
                {tr("Change password securely")} <SettingsArrow />
              </a>
              <button
                type="button"
                className="settings-button settings-button-quiet"
                onClick={() => {
                  void logout().catch((error) => setError(error.message));
                }}
              >
                {tr("Sign out")}
              </button>
            </div>
            <details className="settings-import">
              <summary>{tr("Import an old profile from this browser")}</summary>
              <fieldset disabled={saving}>
                <p className="settings-muted">
                  {tr(
                    "Import editable preferences and your self-reported score. Progress, estimated scores, roles and drafts are excluded. The original stays in this browser.",
                  )}
                </p>
                <label className="settings-consent">
                  <input
                    type="checkbox"
                    checked={importConsent}
                    onChange={(e) => setImportConsent(e.target.checked)}
                  />
                  <span>
                    {tr(
                      "I confirm this browser profile belongs to me and consent to import it into this account.",
                    )}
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
                    {tr("Import preferences")} <SettingsArrow />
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
