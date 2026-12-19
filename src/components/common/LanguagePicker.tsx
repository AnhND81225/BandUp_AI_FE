import { Languages } from "lucide-react";
import { useAppStore } from "../../store/useAppStore";
import "./language-picker.css";
export function LanguagePicker({
  segmented = false,
  first = false,
  compact = false,
}: {
  segmented?: boolean;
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
      {segmented ? (
        <div role="group" aria-label={label} className="flex rounded-full bg-[#f1f5fb] p-1">
          {options.map(([code, name]) => (
            <button
              key={code}
              type="button"
              lang={code}
              className="flex-1 cursor-pointer rounded-full px-3 py-2 text-sm aria-pressed:bg-white aria-pressed:shadow-sm"
              aria-pressed={code === (vi ? "vi" : "en")}
              disabled={changingLanguage}
              onClick={() => chooseLanguage(code)}
            >
              {name}
            </button>
          ))}
        </div>
      ) : first ? (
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
