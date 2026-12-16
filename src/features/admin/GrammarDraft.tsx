import { useEffect, useState, type FormEvent } from "react";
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
      <summary className="ui-button cursor-pointer">Create grammar lesson</summary>
      {open && <Draft sources={sources} refresh={refresh} />}
    </details>
  );
}
function Draft({ sources, refresh }: { sources: Source[]; refresh: () => void }) {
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
      const result = await api<{ state: string }>("/admin/content/bank", {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({
          ...t,
          ...Object.fromEntries(f),
          type: "TRANSFER",
          minutes: 3,
          reviewAfterDays: Number(f.get("reviewAfterDays")),
          objective: "Choose the correct form in context.",

          prerequisites: [],
        }),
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
          Grammar template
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
            <article className="bank-stack">
              <strong>{t.grammar.rule}</strong>
              <p>{t.grammar.example}</p>
              <p>
                {t.grammar.sentence} → {t.grammar.correction}
              </p>
              <p>{t.grammar.explanation}</p>
              <strong>Independent check · 3 min</strong>
              <p>
                {q.prompt} ({q.choices.join(" / ")})
              </p>
              <p>
                {q.choices[q.answer]} · {q.explanation}
              </p>
            </article>
            {eligible.length === 0 && (
              <p role="status">
                No verified source has current display rights. An independent reviewer must verify a
                source before you can save this lesson.
              </p>
            )}
            <label>
              Verified source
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
              Exam track
              <select name="track">
                <option>Academic</option>
                <option>General Training</option>
              </select>
            </label>
            <label>
              Independent reviewer ID
              <input name="reviewerId" required maxLength={255} />
            </label>
            <label>
              Difficulty
              <input name="difficulty" placeholder="B1" maxLength={30} required />
            </label>
            <label>
              Review window in days
              <input type="number" name="reviewAfterDays" min={1} max={365} required />
            </label>
            <label>
              Coverage review reference
              <input name="coverageReviewRef" required maxLength={1000} />
            </label>
            {saved ? (
              <p role="status">
                Draft saved. Open Advanced content workflows to submit for independent review.
              </p>
            ) : (
              <button type="submit" className="ui-button" disabled={!eligible.length}>
                Save grammar draft
              </button>
            )}
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </fieldset>
    </form>
  );
}
