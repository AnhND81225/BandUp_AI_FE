import { Languages } from "lucide-react";
import { useAppStore } from "../../store/useAppStore";
import "./language-picker.css";
export function LanguagePicker({
  first = false,
  compact = false,
}: {
  first?: boolean;
  compact?: boolean;
}) {
  const { vietnamese: vi, chooseLanguage, changingLanguage, languageError } = useAppStore();
  const label = vi ? "Ngôn ngữ" : "Language";
  const options = [
    ["vi", "Tiếng Việt"],
    ["en", "English"],
  ] as const;
  return (
    <div className="language-picker" aria-busy={changingLanguage}>
      {first ? (
        <div className="language-options">
          {options.map(([code, name]) => (
            <button
              lang={code}
              type="button"
              disabled={changingLanguage}
              key={code}
              onClick={() => chooseLanguage(code)}
            >
              {name}
              <span aria-hidden>→</span>
            </button>
          ))}
        </div>
      ) : (
        <label>
          {!compact && <Languages size={17} aria-hidden />}
          <select
            disabled={changingLanguage}
            aria-label={label}
            value={vi ? "vi" : "en"}
            onChange={(event) => chooseLanguage(event.target.value === "vi" ? "vi" : "en")}
          >
            {options.map(([code, name]) => (
              <option lang={code} value={code} key={code}>
                {compact ? code.toUpperCase() : name}
              </option>
            ))}
          </select>
        </label>
      )}
      {languageError && (
        <p role="alert">
          {vi ? "Chưa lưu được ngôn ngữ. Hãy thử lại." : "Language wasn’t saved. Try again."}
        </p>
      )}
    </div>
  );
}
