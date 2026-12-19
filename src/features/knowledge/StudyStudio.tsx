import { tr } from "../../i18n";
import type { ReactNode } from "react";
import { ChevronRight, Layers3, BookOpenText } from "lucide-react";
import "./studio.css";

export function StudyStudio({
  items,
  index,
  choose,
  children,
  disabled = false,
  lessons = false,
}: {
  items: string[];
  index: number;
  choose: (index: number) => void;
  children: ReactNode;
  disabled?: boolean;
  lessons?: boolean;
}) {
  const label = lessons ? "Lessons" : "Words",
    Icon = lessons ? BookOpenText : Layers3;
  return (
    <section
      className="study-studio"
      aria-label={lessons ? tr("Grammar studio") : tr("Vocabulary studio")}
    >
      <aside>
        <header>
          <Icon size={18} aria-hidden />
          {tr(label)}
          <span>{items.length}</span>
        </header>
        <select
          aria-label={tr(label)}
          className="ui-control"
          value={index}
          disabled={disabled}
          onChange={(e) => choose(Number(e.target.value))}
        >
          {items.map((title, i) => (
            <option value={i} key={i}>
              {i + 1}. {title}
            </option>
          ))}
        </select>
        <div className="study-list">
          {items.map((title, i) => (
            <button
              key={i}
              type="button"
              disabled={disabled}
              aria-pressed={i === index}
              onClick={() => choose(i)}
            >
              <span>{String(i + 1).padStart(2, "0")}</span>
              {title}
              {i === index && <ChevronRight size={16} aria-hidden />}
            </button>
          ))}
        </div>
      </aside>
      <article aria-live="polite">{children}</article>
    </section>
  );
}
