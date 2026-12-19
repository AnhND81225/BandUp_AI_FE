import { tr } from "../../i18n";
import { ActionPillButton } from "../../components/common/ActionPillButton";

const features = [
  [
    "feature-todays-plan",
    "01",
    "Your time. Your plan.",
    "Choose 5, 15, 30, or 60 minutes. Find your next task from reviewed practice.",
    "cream",
  ],
  [
    "feature-writing",
    "02",
    "Make space for Writing.",
    "Draft Task 1 or Task 2, review feedback, and try again.",
    "white",
  ],
  [
    "feature-speaking",
    "03",
    "Hear your next step.",
    "Record with consent. Review private audio and confirm your transcript.",
    "blue",
  ],
  [
    "feature-mistake-dna",
    "04",
    "Notice the patterns.",
    "Revisit recurring mistakes from saved attempts and find relevant practice.",
    "lilac",
  ],
  [
    "feature-progress",
    "05",
    "See what you’ve practised.",
    "Follow completed tasks and recorded skill evidence, with goals kept separate from scores.",
    "white",
  ],
];

export function LandingFeaturesSection({ onOpenLogin }: { onOpenLogin: () => void }) {
  return (
    <section id="features" className="public-features">
      <div className="public-section-heading">
        <span>{tr("Inside BandUp")}</span>
        <h2>
          {tr("A little structure.")}
          <br />
          {tr("A clearer next step.")}
        </h2>
      </div>
      <div className="public-feature-grid">
        {features.map(([id, number, title, description, tone]) => (
          <article key={id} id={id} className={`public-feature public-feature-${tone}`}>
            <span className="public-feature-number">{number} /</span>
            <h3>{tr(title)}</h3>
            <p>{tr(description)}</p>
          </article>
        ))}
      </div>
      <details className="public-more">
        <summary>{tr("More about learning and account controls")}</summary>
        <div>
          <p>
            <strong>{tr("A place to begin.")}</strong>{" "}
            {tr(
              "Set your goals, explore supported diagnostics, and browse reviewed practice and knowledge.",
            )}
          </p>
          <p>
            <strong>{tr("A record to return to.")}</strong>{" "}
            {tr(
              "Reopen saved Writing work and review corrections. Assisted practice and independent evidence stay distinct.",
            )}
          </p>
          <p>
            <strong>{tr("Your account data.")}</strong>{" "}
            {tr(
              "Manage preferences and request verified exports or deletion through controlled review.",
            )}
          </p>
          <p>
            <strong>{tr("Still ahead.")}</strong>{" "}
            {tr(
              "Full mock exams are planned. Scheduled vocabulary review is available in Knowledge Hub. Speaking does not provide a validated pronunciation score or calibrated IELTS band.",
            )}
          </p>
        </div>
      </details>
      <footer className="public-footer">
        <div>
          <strong>BandUp AI</strong>
          <p>{tr("Practice with purpose.")}</p>
        </div>
        <ActionPillButton label={tr("Get started")} onClick={onOpenLogin} />
      </footer>
    </section>
  );
}
