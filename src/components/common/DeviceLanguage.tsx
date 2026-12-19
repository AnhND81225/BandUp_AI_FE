import { useTranslation } from "react-i18next";
import { tr, applyLanguage } from "../../i18n";
import { localRecovery } from "../../services/recoveryStorage";

// Signed-out visitors and admin-only accounts have no learner profile.
export function DeviceLanguage({ compact = false }: { compact?: boolean } = {}) {
  const { i18n } = useTranslation();
  return (
    <select
      className={compact ? "study-lang" : "ui-control"}
      style={{ width: "auto" }}
      aria-label={tr("Language")}
      value={i18n.language}
      onChange={(event) => {
        const lang = event.target.value === "vi" ? "vi" : "en";
        localRecovery.setItem("bandup_guide_language", lang);
        applyLanguage(lang);
      }}
    >
      <option value="vi">{compact ? "VI" : "Tiếng Việt"}</option>
      <option value="en">{compact ? "EN" : "English"}</option>
    </select>
  );
}
