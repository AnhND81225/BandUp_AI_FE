import { ArrowUpRight } from "lucide-react";
import "./coverage.css";
import i18n, { tr } from "../../i18n";
import { useState } from "react";
import { dashboard } from "../../services/adaptive";
import type { Dashboard } from "../../services/adaptive";
import { GrammarLink } from "../knowledge/Grammar";
import { skillLabel } from "../mistakes/labels";
const studios = ["Listening", "Reading", "Writing", "Speaking"];
// The planner owns assigned work. These links only suggest separate studio practice.
export function studioSuggestion(data: Dashboard) {
  if (!data.coverage) return;
  const vi = i18n.language === "vi";
  const choices = studios.map((name) => {
    const row = data.coverage?.find((r) => r.skill === name.toUpperCase());
    const objective = name === "Reading" || name === "Listening";
    if (!row)
      return {
        name,
        priority: 3,
        reason: vi ? "Chưa có bài đánh giá." : "No assessment recorded yet.",
      };
    if (objective && row.independent && row.freshIndependent === 0)
      return {
        name,
        priority: 1,
        reason: vi ? "Đã đến lúc kiểm tra lại." : "Your last check is due for review.",
      };
    if (objective && row.independent && row.latestMisses)
      return {
        name,
        priority: 0,
        reason: vi
          ? `Bạn sai ${row.latestMisses} câu ở lần tự làm gần nhất.`
          : `You missed ${row.latestMisses} ${row.latestMisses === 1 ? "question" : "questions"} on your last independent check.`,
      };
    if (objective && !row.independent)
      return {
        name,
        priority: 2,
        reason: vi ? "Thử làm bài không dùng gợi ý." : "Try a check without hints.",
      };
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
        {tr("Open")} {step.name} Studio
      </a>
    </div>
  );
}

export function Coverage({ data }: { data: Dashboard }) {
  const vi = i18n.language === "vi";
  const step = studioSuggestion(data);
  const count = studios.filter((name) =>
    data.coverage?.some((row) => row.skill === name.toUpperCase() && row.attempts > 0),
  ).length;
  return (
    <section className="ui-surface skill-overview" aria-label={tr("Four-skill practice")}>
      <header>
        <h2 className="text-[18px] font-medium">
          {vi ? "4 kỹ năng luyện tập" : "Skill shortcuts"}
        </h2>
        {data.coverage && (
          <span>{vi ? `Đã đánh giá ${count}/4 kỹ năng` : `${count} of 4 skills assessed`}</span>
        )}
      </header>
      <div className="skill-options">
        {studios.map((name, i) => {
          const label = vi ? ["Nghe", "Đọc", "Viết", "Nói"][i] : name;
          const skill = name.toLowerCase();
          return (
            <a className="ui-button" key={name} href={"#" + skill + "-studio"}>
              <img alt="" src={"/study/skill_" + skill + "_cutout.png"} />
              <span>
                {label}
                <ArrowUpRight aria-hidden size={15} />
              </span>
              {step?.name === name && <strong>{vi ? "Nên luyện tiếp" : "Up next"}</strong>}
            </a>
          );
        })}
      </div>
      {data.coverage && (
        <details>
          <summary className="cursor-pointer text-sm">
            {vi ? "Chi tiết đánh giá" : "Assessment details"}
          </summary>
          {studios.map((name, i) => {
            const row = data.coverage?.find((r) => r.skill === name.toUpperCase());
            const suggested = step?.name === name;
            return (
              <article key={name}>
                <h3>{vi ? ["Nghe", "Đọc", "Viết", "Nói"][i] : name}</h3>
                {row ? (
                  <>
                    <span>
                      {vi ? `${row.attempts} bài đã đánh giá` : `${row.attempts} assessed`} ·{" "}
                      {row.independent} {vi ? "tự làm" : "independent"}
                    </span>
                    {i < 2 && row.freshIndependent !== undefined && (
                      <small>
                        {row.freshIndependent > 0
                          ? vi
                            ? `${row.freshIndependent} bài trong kỳ ôn`
                            : `${row.freshIndependent} within the review period`
                          : row.independent
                            ? vi
                              ? "Đến hạn kiểm tra lại"
                              : "Due for a fresh check"
                            : vi
                              ? "Cần làm bài độc lập"
                              : "Independent check needed"}
                      </small>
                    )}
                    <time dateTime={row.lastActivity}>
                      {new Date(row.lastActivity).toLocaleDateString(vi ? "vi-VN" : "en-GB", {
                        dateStyle: "medium",
                      })}
                    </time>
                    {suggested && step.priority === 0 && <small>{step.reason}</small>}
                  </>
                ) : (
                  <span>{tr("No assessed work yet")}</span>
                )}
              </article>
            );
          })}
          <p>
            {tr(
              "Current track · Independent checks count answered, reviewed questions. Writing and Speaking provide feedback only.",
            )}
          </p>
        </details>
      )}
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
      <section className="ui-surface px-md py-sm" aria-label={tr("Studio suggestion")}>
        <StudioStep data={data} />
      </section>
    );
  return (
    <section
      className="ui-surface flex items-center flex-wrap gap-md p-md"
      aria-label={tr("Focused practice")}
    >
      {due !== undefined && due > 0 && (
        <>
          <div className="grow">
            <strong>
              {due} {due === 1 ? "word" : tr("words")} {tr("scheduled for review")}
            </strong>
            <p className="text-sm">{tr("Available sources are checked when you open the deck.")}</p>
          </div>
          <a className="ui-button" href="#knowledge-hub?study=due">
            {tr("Review vocabulary")}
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
        <p role="alert">
          {tr("Could not load coverage. Retry when your learning record is available.")}
        </p>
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
            {tr("of 4 skills still need assessment evidence.")}
          </p>
          <a className="ui-button" href="#exam-center">
            {tr("Find a timed check")}
          </a>
          <p>{tr("Practice history alone cannot predict exam readiness or an overall band.")}</p>
        </div>
      )}
    </div>
  );
}
