import { tr } from "../../i18n";
import { useRef, useState, type FormEvent } from "react";
import { api } from "../../services/api";
import { useSessionSubject } from "../auth/AuthGate";
import type { Source } from "./ContentAdminView";

import { type Cue, validTranscript } from "../listening/ListeningPlayer";
async function loadClip(data: FormData) {
  const file = data.get("audio");
  if (!(file instanceof File) || file.size < 32044 || file.size > 640044)
    throw new Error("Select a 1–20 second WAV recording.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const transcript = String(data.get("lines"))
    .trim()
    .split(/\r?\n/)
    .map((line) => {
      const [start, end, ...words] = line.trim().split(/\s+/);
      return { startMs: Number(start), endMs: Number(end), text: words.join(" ") };
    });
  if (!validTranscript(transcript, Math.floor((bytes.length - 44) / 32)))
    throw new Error(
      "Check transcript times and text. Segments must be ordered, within the recording and never overlap.",
    );
  let raw = "";
  for (let i = 0; i < bytes.length; i += 8192)
    raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return { wave: btoa(raw), transcript };
}
export interface ReadingBody {
  wave: string;
  transcript: Cue[];
  cueByQuestion: Record<string, number>;
  durationMs: number;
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
  vocabulary: {
    lemma: string;
    sense: string;
    context: string;
    topic?: string;
    ipa?: string;
    collocation?: string;
  }[];
}

export function readingInput(
  data: FormData,
  subject: string,
  clip?: Awaited<ReturnType<typeof loadClip>>,
) {
  const field = (name: string) => {
    const value = String(data.get(name) ?? "").trim();
    if (!value) throw new Error("Complete all fields with non-blank text.");
    return value;
  };
  const reviewerId = field("reviewer");
  if (reviewerId === subject) throw new Error("Assign a different reviewer.");
  const passage = clip ? "" : field("passage");
  const cues: Record<string, number> = {};
  const evidence: ReadingBody["evidence"] = {};
  const questions = data.getAll("question").map((_, i) => {
    const id = "q" + (i + 1),
      kind = clip ? "detail" : field(id + "kind"),
      quote = clip ? "" : field(id + "quote");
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
    if (clip) {
      const index = Number(field(id + "cue")) - 1;
      if (!clip.transcript[index])
        throw new Error("Select a transcript line for question " + (i + 1) + ".");
      cues[id] = index;
    } else if (!passage.includes(quote) || passage.indexOf(quote) !== passage.lastIndexOf(quote))
      throw new Error(
        "Evidence for question " + (i + 1) + " must appear exactly once in the passage.",
      );
    evidence[id] = { kind, quote };
    return {
      id,
      skillId: clip ? "listening" : "reading",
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
    return {
      lemma,
      sense,
      context,
      ...Object.fromEntries(
        ["topic", "ipa", "collocation"]
          .map((k) => [
            k,
            String(data.get(id + k) ?? "").trim() ||
              (k === "topic" ? String(data.get("deckTopic") ?? "").trim() : ""),
          ])
          .filter(([, v]) => v),
      ),
    };
  });
  return {
    type: clip ? "LISTENING" : "READING",
    skillId: clip ? "listening" : "reading",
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
    ...(clip
      ? { listening: { ...clip, evidence: cues } }
      : { reading: { passage, evidence, vocabulary } }),
  };
}

export type BankTemplate = Omit<
  ReturnType<typeof readingInput>,
  "listening" | "sourceId" | "reviewerId" | "coverageReviewRef"
> & {
  reading?: {
    passage: string;
    evidence: ReadingBody["evidence"];
    vocabulary: ReadingBody["vocabulary"];
  };
  listening?: { transcript: Cue[]; evidence: Record<string, number> };
};
function Entries({
  words = false,
  listening = false,
  template,
}: {
  words?: boolean;
  listening?: boolean;
  template?: BankTemplate;
}) {
  const [ids, setIds] = useState(
    () =>
      (words ? template?.reading?.vocabulary : template?.questions)?.map((_, i) => String(i)) ?? [
        "first",
      ],
  );
  const noun = words ? "word" : "question";
  return (
    <section className="bank-stack">
      <h4>
        {words ? tr("Vocabulary") : "Questions"} · {ids.length}
      </h4>
      {words && (
        <label>
          Shared topic for this set (optional)
          <input
            name="deckTopic"
            maxLength={80}
            placeholder="Applies to words without their own topic"
          />
        </label>
      )}
      {ids.map((key, i) => {
        const word = template?.reading?.vocabulary[Number(key)];
        const q = template?.questions[Number(key)];
        const evidence = q && template?.reading?.evidence[q.id];
        const id = words ? "w" + i : "q" + (i + 1);
        return (
          <fieldset key={key} className="bank-entry bank-grid">
            <legend>
              {words ? "Word" : tr("Question")} {i + 1}
            </legend>
            <input type="hidden" name={noun} value={key} />
            {words ? (
              <>
                <label>
                  {tr("Word or phrase")}
                  <input required name={id + "lemma"} defaultValue={word?.lemma} maxLength={80} />
                </label>
                <label>
                  {tr("Meaning")}
                  <input required name={id + "sense"} defaultValue={word?.sense} maxLength={200} />
                </label>
                <label className="bank-wide">
                  {tr("Context from passage")}
                  <textarea
                    required
                    name={id + "context"}
                    defaultValue={word?.context}
                    maxLength={500}
                  />
                </label>
                <label>
                  {tr("Topic (optional)")}
                  <input name={id + "topic"} defaultValue={word?.topic} maxLength={80} />
                </label>
                <label>
                  {tr("IPA (optional)")}
                  <input name={id + "ipa"} defaultValue={word?.ipa} maxLength={100} />
                </label>
                <label>
                  {tr("Collocation (optional)")}
                  <input
                    name={id + "collocation"}
                    defaultValue={word?.collocation}
                    maxLength={160}
                  />
                </label>
              </>
            ) : (
              <>
                <label className="bank-wide">
                  {tr("Question text")}
                  <textarea
                    required
                    name={id + "prompt"}
                    defaultValue={q?.prompt}
                    maxLength={4000}
                  />
                </label>
                <label>
                  {tr("Choices, one per line")}
                  <textarea
                    required
                    rows={4}
                    name={id + "choices"}
                    defaultValue={q?.choices.join("\n")}
                    placeholder={"Library\nMuseum\nStation"}
                  />
                </label>
                <label>
                  Correct choice number (starts at 1)
                  <input
                    required
                    type="number"
                    min={1}
                    max={6}
                    name={id + "answer"}
                    defaultValue={q && q.answer + 1}
                  />
                </label>
                {listening ? (
                  <label>
                    Transcript line number (starts at 1)
                    <input
                      type="number"
                      name={id + "cue"}
                      defaultValue={
                        q && template?.listening && template.listening.evidence[q.id] + 1
                      }
                      min={1}
                      max={80}
                      required
                    />
                  </label>
                ) : (
                  <>
                    <label>
                      {tr("Evidence type")}
                      <select name={id + "kind"} defaultValue={evidence?.kind}>
                        <option value="PARAPHRASE">{tr("Paraphrase")}</option>
                        <option value="DISTRACTOR">{tr("Distractor")}</option>
                      </select>
                    </label>
                    <label>
                      {tr("Exact quote from passage")}
                      <textarea
                        required
                        maxLength={500}
                        name={id + "quote"}
                        defaultValue={evidence?.quote}
                      />
                    </label>
                  </>
                )}
                <label className="bank-wide">
                  {tr("Answer explanation")}
                  <textarea
                    required
                    name={id + "explanation"}
                    defaultValue={q?.explanation}
                    maxLength={2000}
                  />
                </label>
              </>
            )}
            {ids.length > 1 && (
              <button
                className="ui-button"
                type="button"
                onClick={() => setIds(ids.filter((v) => v !== key))}
              >
                {tr("Remove")} {noun} {i + 1}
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
        {tr("Add")} {noun}
      </button>
    </section>
  );
}
export function ReadingDraft({
  sources,
  saved,
  listening = false,
  template,
  cancel,
}: {
  listening?: boolean;
  template?: BankTemplate;
  cancel?: () => void;
  sources: Source[];
  saved: () => void;
}) {
  const subject = useSessionSubject();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const last = useRef({ body: "", key: "" });
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    try {
      const data = new FormData(event.currentTarget);
      setBusy(true);
      const body = JSON.stringify(
        readingInput(data, subject, listening ? await loadClip(data) : undefined),
      );
      if (last.current.body !== body) last.current = { body, key: crypto.randomUUID() };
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
            {listening ? "Recording title" : "Passage title"}
            <input required name="title" defaultValue={template?.title} maxLength={200} />
          </label>
          <label>
            {listening ? "Listening" : "Reading"} {tr("track")}
            <select name="track" defaultValue={template?.track}>
              <option>Academic</option>
              <option>General Training</option>
            </select>
          </label>
          <label>
            {tr("Source")}
            <select required name="source" defaultValue="">
              <option value="">{tr("Choose a source")}</option>
              {sources.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} · {s.rights_status === "VERIFIED" ? "Verified" : "Awaiting review"}
                </option>
              ))}
            </select>
          </label>
          <label>
            {tr("Independent reviewer ID")}
            <input required name="reviewer" maxLength={255} />
          </label>
          <label>
            {tr("Learning objective")}
            <input required name="objective" defaultValue={template?.objective} maxLength={1000} />
          </label>
          <label>
            {tr("Difficulty")}
            <input
              required
              name="difficulty"
              defaultValue={template?.difficulty}
              placeholder="B1"
              maxLength={30}
            />
          </label>
          <label>
            {tr("Minutes")}
            <input
              type="number"
              required
              name="minutes"
              min={1}
              max={60}
              defaultValue={template?.minutes ?? 10}
            />
          </label>
          <label>
            {tr("Review interval in days")}
            <input
              required
              name="days"
              type="number"
              min={1}
              max={365}
              defaultValue={template?.reviewAfterDays ?? 30}
            />
          </label>
          <label className="bank-wide">
            {tr("Coverage review reference")}
            <input name="ref" required maxLength={1000} />
          </label>
          {listening ? (
            <>
              <label className="bank-wide">
                Recording · WAV, 16 kHz mono PCM16, 1–20 seconds
                <input type="file" name="audio" accept=".wav" required />
              </label>
              <label className="bank-wide">
                Transcript · one segment per line (start ms, end ms, text)
                <textarea
                  name="lines"
                  defaultValue={template?.listening?.transcript
                    .map((c) => [c.startMs, c.endMs, c.text].join(" "))
                    .join("\n")}
                  required
                  rows={5}
                  placeholder="0 1500 Welcome to the library."
                />
              </label>
            </>
          ) : (
            <label className="bank-wide">
              {tr("Passage text")}
              <textarea
                required
                rows={9}
                maxLength={16000}
                name="passage"
                defaultValue={template?.reading?.passage}
              />
            </label>
          )}
        </div>
        <Entries template={template} listening={listening} />
        {!listening && <Entries template={template} words />}
        {error && <p role="alert">{error}</p>}
        <button className="ui-button" disabled={!sources.length} type="submit">
          {busy ? tr("Saving…") : listening ? "Save Listening draft" : "Save Reading draft"}
        </button>
        {cancel && (
          <button type="button" className="ui-button" onClick={cancel}>
            {tr("Discard edits")}
          </button>
        )}{" "}
      </fieldset>
    </form>
  );
}
