import { useState } from "react";
import { dashboard } from "../../services/adaptive";
import type { Dashboard } from "../../services/adaptive";
import { GrammarLink } from "../knowledge/Grammar";
import { skillLabel } from "../mistakes/labels";
const studios = ["Listening", "Reading", "Writing", "Speaking"];
// The planner owns assigned work. These links only suggest separate studio practice.
export function studioSuggestion(data: Dashboard) {
  if (!data.coverage) return;
  const choices = studios.map((name) => {
    const row = data.coverage?.find((r) => r.skill === name.toUpperCase());
    const objective = name === "Reading" || name === "Listening";
    if (!row) return { name, priority: 3, reason: "No assessment recorded yet." };
    if (objective && row.independent && row.freshIndependent === 0)
      return { name, priority: 1, reason: "Your last check is due for review." };
    if (objective && row.independent && row.latestMisses)
      return {
        name,
        priority: 0,
        reason: `You missed ${row.latestMisses} ${row.latestMisses === 1 ? "question" : "questions"} on your last independent check.`,
      };
    if (objective && !row.independent)
      return { name, priority: 2, reason: "Try a check without hints." };
  });
  return choices.filter((c) => c !== undefined).sort((a, b) => a.priority - b.priority)[0];
}

function StudioStep({ data }: { data: Dashboard }) {
  const step = studioSuggestion(data);
  if (!step) return null;
  return (
    <div className="flex flex-wrap items-center gap-sm my-sm">
      <p className="grow">
        <strong>{step.name}</strong> · {step.reason}
      </p>
      <a className="ui-button" href={"#" + step.name.toLowerCase() + "-studio"}>
        Open {step.name} Studio
      </a>
    </div>
  );
}

export function Coverage({ data }: { data: Dashboard }) {
  if (!data.coverage) return null;
  return (
    <section className="ui-surface p-lg" aria-label="Four-skill practice">
      <h2 className="font-title text-title-lg">Four-skill practice</h2>
      <p className="text-sm text-on-surface-variant mb-md">
        Current track · Independent checks count answered, reviewed questions. Writing and Speaking
        provide feedback only.
      </p>
      <StudioStep data={data} />
      <div className="grid gap-sm sm:grid-cols-2 xl:grid-cols-4">
        {studios.map((name) => {
          const row = data.coverage?.find((r) => r.skill === name.toUpperCase());
          return (
            <div
              key={name}
              className="flex flex-col items-start gap-sm rounded-lg bg-surface-container-low p-md"
            >
              <h3 className="font-semibold">{name}</h3>
              {row ? (
                <>
                  <span>
                    {row.attempts} assessed · {row.independent} independent
                  </span>
                  {row.freshIndependent !== undefined &&
                    ["READING", "LISTENING"].includes(row.skill) && (
                      <small>
                        {row.freshIndependent > 0
                          ? row.freshIndependent + " within the review period"
                          : row.independent > 0
                            ? "Due for a fresh check"
                            : "Independent check needed"}
                      </small>
                    )}
                  <time className="text-sm" dateTime={row.lastActivity}>
                    {new Date(row.lastActivity).toLocaleDateString()}
                  </time>
                </>
              ) : (
                <span>No assessed work yet</span>
              )}
              <a className="ui-button mt-auto" href={"#" + name.toLowerCase() + "-studio"}>
                Practise {name}
              </a>
            </div>
          );
        })}
      </div>
    </section>
  );
}
export function StudyFocus({ data }: { data: Dashboard }) {
  const skill = data.roadmap?.focusSkill;
  const due = data.scheduledWords;
  const studio = !due && !skill?.startsWith("grammar.") && studioSuggestion(data);
  if (!studio && !due && !skill?.startsWith("grammar.")) return null;
  if (studio)
    return (
      <section className="ui-surface px-md py-sm" aria-label="Studio suggestion">
        <StudioStep data={data} />
      </section>
    );
  return (
    <section
      className="ui-surface flex items-center flex-wrap gap-md p-md"
      aria-label="Focused practice"
    >
      {due !== undefined && due > 0 && (
        <>
          <div className="grow">
            <strong>
              {due} {due === 1 ? "word" : "words"} scheduled for review
            </strong>
            <p className="text-sm">Available sources are checked when you open the deck.</p>
          </div>
          <a className="ui-button" href="#knowledge-hub?study=due">
            Review vocabulary
          </a>
        </>
      )}
      {skill?.startsWith("grammar.") && <GrammarLink skill={skill} />}
    </section>
  );
}
export function focusTip(data: Dashboard | null) {
  const skill = data?.roadmap?.focusSkill;
  if (skill)
    return (
      "Focus on " +
      skillLabel(skill) +
      ". Try a question without hints, then compare your answer with the feedback."
    );
  if (data?.scheduledWords)
    return "Your vocabulary review is due. Recall the meaning before revealing the answer, then rate each word.";
  const step = data && studioSuggestion(data);
  if (step)
    return (
      step.reason +
      " " +
      (step.name === "Listening"
        ? "Listen once, then compare the transcript after submitting."
        : step.name === "Reading"
          ? "Locate the sentence supporting each answer before submitting."
          : step.name === "Writing"
            ? "Outline a claim and one supporting example before writing."
            : "Record one answer and listen for pauses before trying again.")
    );
  return undefined;
}

export function CoverageCheck() {
  const [data, setData] = useState<Dashboard>();
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);
  async function check() {
    setLoading(true);
    setError(false);
    setData(undefined);
    try {
      const result = await dashboard();
      if (!Array.isArray(result.coverage)) setError(true);
      else setData(result);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="flex flex-col items-start gap-sm">
      <button className="ui-button" type="button" disabled={loading} onClick={check}>
        {loading ? "Checking…" : "Check four-skill coverage"}
      </button>
      {error && (
        <p role="alert">Could not load coverage. Retry when your learning record is available.</p>
      )}
      {data && (
        <div className="w-full">
          <Coverage data={data} />
          <p>
            {
              studios.filter(
                (name) =>
                  !data.coverage?.some((r) => r.skill === name.toUpperCase() && r.attempts > 0),
              ).length
            }{" "}
            of 4 skills still need assessment evidence.
          </p>
          <a className="ui-button" href="#exam-center">
            Find a timed check
          </a>
          <p>Practice history alone cannot predict exam readiness or an overall band.</p>
        </div>
      )}
    </div>
  );
}
