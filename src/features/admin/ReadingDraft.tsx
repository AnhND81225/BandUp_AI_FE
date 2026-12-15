import { useRef, useState, type FormEvent } from "react";
import { api } from "../../services/api";
import { useSessionSubject } from "../auth/AuthGate";
import type { Source } from "./ContentAdminView";

export interface ReadingBody {
  prompt: string;
  minutes: number;
  coverageReviewRef: string;
  reviewAfterDays: number;
  questions: {
    id: string;
    prompt: string;
    choices: string[];
    answer: number;
    explanation: string;
    patternKey: string;
    critical: boolean;
  }[];
  evidence: Record<string, { kind: string; quote: string }>;
  vocabulary: { lemma: string; sense: string; context: string }[];
}

export function readingInput(data: FormData, subject: string) {
  const field = (name: string) => {
    const value = String(data.get(name) ?? "").trim();
    if (!value) throw new Error("Complete all fields with non-blank text.");
    return value;
  };
  const reviewerId = field("reviewer");
  if (reviewerId === subject) throw new Error("Assign a different reviewer.");
  const passage = field("passage");
  const evidence: ReadingBody["evidence"] = {};
  const questions = data.getAll("question").map((_, i) => {
    const id = "q" + (i + 1),
      kind = field(id + "kind"),
      quote = field(id + "quote");
    const choices = field(id + "choices")
      .split(/\r?\n/)
      .map((c) => c.trim());
    const answer = Number(field(id + "answer")) - 1;
    if (
      choices.length < 2 ||
      choices.length > 6 ||
      choices.some((c) => !c || c.length > 1000) ||
      new Set(choices.map((c) => c.toLowerCase())).size !== choices.length
    )
      throw new Error(
        "Question " + (i + 1) + " needs 2–6 distinct choices, each up to 1,000 characters.",
      );
    if (!Number.isInteger(answer) || answer < 0 || answer >= choices.length)
      throw new Error("Choose an existing answer number for question " + (i + 1) + ".");
    if (!passage.includes(quote) || passage.indexOf(quote) !== passage.lastIndexOf(quote))
      throw new Error(
        "Evidence for question " + (i + 1) + " must appear exactly once in the passage.",
      );
    evidence[id] = { kind, quote };
    return {
      id,
      skillId: "reading",
      patternKey: kind.toLowerCase(),
      prompt: field(id + "prompt"),
      choices,
      answer,
      explanation: field(id + "explanation"),
      critical: false,
    };
  });
  const vocabulary = data.getAll("word").map((_, i) => {
    const id = "w" + i,
      lemma = field(id + "lemma"),
      sense = field(id + "sense"),
      context = field(id + "context");
    if (!passage.includes(context) || !context.toLowerCase().includes(lemma.toLowerCase()))
      throw new Error(
        "Copy the context for word " + (i + 1) + " from the passage, including the word.",
      );
    return { lemma, sense, context };
  });
  return {
    type: "READING",
    skillId: "reading",
    sourceId: field("source"),
    reviewerId,
    title: field("title"),
    track: field("track"),
    objective: field("objective"),
    difficulty: field("difficulty"),
    minutes: Number(field("minutes")),
    reviewAfterDays: Number(field("days")),
    coverageReviewRef: field("ref"),
    prerequisites: [],
    questions,
    reading: { passage, evidence, vocabulary },
  };
}

function Entries({ words = false }: { words?: boolean }) {
  const [ids, setIds] = useState(["first"]);
  const noun = words ? "word" : "question";
  return (
    <section className="bank-stack">
      <h4>
        {words ? "Vocabulary" : "Questions"} · {ids.length}
      </h4>
      {ids.map((key, i) => {
        const id = words ? "w" + i : "q" + (i + 1);
        return (
          <fieldset key={key} className="bank-entry bank-grid">
            <legend>
              {words ? "Word" : "Question"} {i + 1}
            </legend>
            <input type="hidden" name={noun} value={key} />
            {words ? (
              <>
                <label>
                  Word or phrase
                  <input required name={id + "lemma"} maxLength={80} />
                </label>
                <label>
                  Meaning
                  <input required name={id + "sense"} maxLength={200} />
                </label>
                <label className="bank-wide">
                  Context from passage
                  <textarea required name={id + "context"} maxLength={500} />
                </label>
              </>
            ) : (
              <>
                <label className="bank-wide">
                  Question text
                  <textarea required name={id + "prompt"} maxLength={4000} />
                </label>
                <label>
                  Choices, one per line
                  <textarea
                    required
                    rows={4}
                    name={id + "choices"}
                    placeholder={"Library\nMuseum\nStation"}
                  />
                </label>
                <label>
                  Correct choice number (starts at 1)
                  <input required type="number" min={1} max={6} name={id + "answer"} />
                </label>
                <label>
                  Evidence type
                  <select name={id + "kind"}>
                    <option value="PARAPHRASE">Paraphrase</option>
                    <option value="DISTRACTOR">Distractor</option>
                  </select>
                </label>
                <label>
                  Exact quote from passage
                  <textarea required maxLength={500} name={id + "quote"} />
                </label>
                <label className="bank-wide">
                  Answer explanation
                  <textarea required name={id + "explanation"} maxLength={2000} />
                </label>
              </>
            )}
            {ids.length > 1 && (
              <button
                className="ui-button"
                type="button"
                onClick={() => setIds(ids.filter((v) => v !== key))}
              >
                Remove {noun} {i + 1}
              </button>
            )}
          </fieldset>
        );
      })}
      <button
        type="button"
        className="ui-button"
        disabled={ids.length >= (words ? 40 : 30)}
        onClick={() => setIds([...ids, crypto.randomUUID()])}
      >
        Add {noun}
      </button>
    </section>
  );
}
export function ReadingDraft({ sources, saved }: { sources: Source[]; saved: () => void }) {
  const subject = useSessionSubject();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const last = useRef({ body: "", key: "" });
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    try {
      const body = JSON.stringify(readingInput(new FormData(event.currentTarget), subject));
      if (last.current.body !== body) last.current = { body, key: crypto.randomUUID() };
      setBusy(true);
      setError("");
      const result = await api<{ state: string; versionId: string }>("/admin/content/bank", {
        method: "POST",
        headers: { "Idempotency-Key": last.current.key },
        body,
      });
      if (result.state !== "DRAFT" || !result.versionId)
        throw new Error("Refresh the list to verify the saved draft.");
      saved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save draft.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={save}>
      <fieldset className="bank-stack" disabled={busy}>
        <div className="bank-grid">
          <label>
            Passage title
            <input required name="title" maxLength={200} />
          </label>
          <label>
            Reading track
            <select name="track">
              <option>Academic</option>
              <option>General Training</option>
            </select>
          </label>
          <label>
            Source
            <select required name="source" defaultValue="">
              <option value="">Choose a source</option>
              {sources.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} · {s.rights_status === "VERIFIED" ? "Verified" : "Awaiting review"}
                </option>
              ))}
            </select>
          </label>
          <label>
            Independent reviewer ID
            <input required name="reviewer" maxLength={255} />
          </label>
          <label>
            Learning objective
            <input required name="objective" maxLength={1000} />
          </label>
          <label>
            Difficulty
            <input required name="difficulty" placeholder="B1" maxLength={30} />
          </label>
          <label>
            Minutes
            <input type="number" required name="minutes" min={1} max={60} defaultValue={10} />
          </label>
          <label>
            Review interval in days
            <input required name="days" type="number" min={1} max={365} defaultValue={30} />
          </label>
          <label className="bank-wide">
            Coverage review reference
            <input name="ref" required maxLength={1000} />
          </label>
          <label className="bank-wide">
            Passage text
            <textarea required rows={9} maxLength={16000} name="passage" />
          </label>
        </div>
        <Entries />
        <Entries words />
        {error && <p role="alert">{error}</p>}
        <button className="ui-button" disabled={!sources.length} type="submit">
          {busy ? "Saving…" : "Save Reading draft"}
        </button>
      </fieldset>
    </form>
  );
}
