import { tr } from "../../i18n";
import { useRef, useEffect, useState, type FormEvent } from "react";
import { api } from "../../services/api";
import type { Source } from "./ContentAdminView";
import { useSessionSubject } from "../auth/AuthGate";

type Template = {
  title: string;
  skillId: string;
  grammar: Record<string, string>;
  questions: {
    id: string;
    prompt: string;
    answer: number;
    choices: string[];
    explanation: string;
  }[];
};
export function GrammarDraft({ sources, refresh }: { sources: Source[]; refresh: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <details
      className="ui-panel reading-bank bank-stack"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary className="ui-button cursor-pointer">{tr("Create grammar lesson")}</summary>
      {open && <Draft sources={sources} refresh={refresh} />}
    </details>
  );
}
function Draft({ sources, refresh }: { sources: Source[]; refresh: () => void }) {
  const last = useRef({ body: "", key: "" });
  const actor = useSessionSubject();
  const [templates, setTemplates] = useState<Template[]>([]),
    [index, setIndex] = useState(0),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [saved, setSaved] = useState(false);
  useEffect(() => {
    const c = new AbortController();
    api<Template[]>("/admin/content/grammar/templates", { signal: c.signal })
      .then((data) => {
        if (!c.signal.aborted) setTemplates(data);
      })
      .catch((e) => {
        if (!c.signal.aborted) setError(e.message);
      });
    return () => c.abort();
  }, []);
  const eligible = sources.filter(
    (s) =>
      s.rights_status === "VERIFIED" &&
      s.checked_at &&
      s.allowed_uses?.includes("DISPLAY") &&
      (!s.expires_at || Date.parse(s.expires_at) > Date.now()),
  );
  const t = templates[index],
    q = t?.questions[0];
  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get("reviewerId") === actor) {
      setError("Assign an independent reviewer.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const take = (key: string) => {
        const value = String(f.get(key) ?? "").trim();
        f.delete(key);
        return value;
      };
      const grammar = { ...t.grammar };
      for (const key of ["rule", "example", "sentence", "correction", "explanation"])
        grammar[key] = take("guided-" + key);
      const prompt = take("check-prompt"),
        choices = take("check-options")
          .split(/\r?\n/)
          .map((v) => v.trim()),
        answer = Number(take("check-answer")) - 1,
        explanation = take("check-reason");
      if (
        choices.length < 2 ||
        choices.length > 6 ||
        !choices[answer] ||
        choices.some((c) => !c) ||
        new Set(choices.map((c) => c.toLowerCase())).size !== choices.length
      )
        throw new Error("Provide 2–6 different options and select an existing answer number.");
      const body = JSON.stringify({
        ...t,
        ...Object.fromEntries(f),
        grammar,
        questions: [{ ...q, prompt, choices, answer, explanation }, ...t.questions.slice(1)],
        type: "TRANSFER",
        minutes: 3,
        reviewAfterDays: Number(f.get("reviewAfterDays")),
        objective: "Choose the correct form in context.",
        prerequisites: [],
      });
      if (last.current.body !== body) last.current = { body, key: crypto.randomUUID() };
      const result = await api<{ state: string }>("/admin/content/bank", {
        method: "POST",
        headers: { "Idempotency-Key": last.current.key },
        body,
      });
      if (result.state !== "DRAFT") throw new Error("Refresh to confirm your draft.");
      setSaved(true);
      refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={create}>
      <fieldset className="bank-stack" disabled={busy}>
        <label>
          {tr("Grammar template")}
          <select
            required
            value={index}
            onChange={(e) => {
              setIndex(Number(e.target.value));
              setSaved(false);
              setError("");
            }}
          >
            {templates.map((v, i) => (
              <option value={i} key={v.title}>
                {v.title}
              </option>
            ))}
          </select>
        </label>
        {t && (
          <>
            <fieldset key={index} className="bank-grid">
              <legend>{tr("Guided lesson")}</legend>
              <label className="bank-wide">
                {tr("Lesson title")}
                <input required name="title" maxLength={200} defaultValue={t.title} />
              </label>
              {["rule", "example", "sentence", "correction", "explanation"].map((key) => (
                <label key={key}>
                  {key === "sentence" ? "Sentence to correct" : key[0].toUpperCase() + key.slice(1)}
                  <textarea
                    required
                    name={"guided-" + key}
                    maxLength={key === "rule" || key === "explanation" ? 800 : 500}
                    defaultValue={t.grammar[key]}
                  />
                </label>
              ))}
              <strong className="bank-wide">Independent check · use a different sentence</strong>
              <label>
                {tr("Question")}
                <textarea required name="check-prompt" maxLength={4000} defaultValue={q.prompt} />
              </label>
              <label>
                {tr("Choices, one per line")}
                <textarea required name="check-options" defaultValue={q.choices.join("\n")} />
              </label>
              <label>
                {tr("Correct choice number")}
                <input
                  required
                  name="check-answer"
                  type="number"
                  min={1}
                  max={6}
                  defaultValue={q.answer + 1}
                />
              </label>
              <label>
                {tr("Answer explanation")}
                <textarea
                  required
                  name="check-reason"
                  maxLength={2000}
                  defaultValue={q.explanation}
                />
              </label>
            </fieldset>
            {eligible.length === 0 && (
              <p role="status">
                No verified source has current display rights. An independent reviewer must verify a
                source before you can save this lesson.
              </p>
            )}
            <label>
              {tr("Verified source")}
              <select disabled={!eligible.length} name="sourceId" required defaultValue="">
                <option value="">Select a source covering this material</option>
                {eligible.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {tr("Exam track")}
              <select name="track">
                <option>Academic</option>
                <option>General Training</option>
              </select>
            </label>
            <label>
              {tr("Independent reviewer ID")}
              <input name="reviewerId" required maxLength={255} />
            </label>
            <label>
              {tr("Difficulty")}
              <input name="difficulty" placeholder="B1" maxLength={30} required />
            </label>
            <label>
              {tr("Review window in days")}
              <input type="number" name="reviewAfterDays" min={1} max={365} required />
            </label>
            <label>
              {tr("Coverage review reference")}
              <input name="coverageReviewRef" required maxLength={1000} />
            </label>
            {saved ? (
              <p role="status">
                Draft saved. Open Advanced content workflows to submit for independent review.
              </p>
            ) : (
              <button type="submit" className="ui-button" disabled={!eligible.length}>
                {tr("Save grammar draft")}
              </button>
            )}
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </fieldset>
    </form>
  );
}
