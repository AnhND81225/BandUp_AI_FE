import { StudioHeading } from "../../components/layout/StudioHeading";
import { tr } from "../../i18n";
import { AddWord } from "../knowledge/LanguageTools";
import { useEffect, useRef, useState } from "react";
import {
  ListeningPlayer,
  validTranscript,
  type Replay,
  type Cue,
} from "../listening/ListeningPlayer";
import { ArrowLeft, MessageSquare, Clock3 } from "lucide-react";
import { ActionPillButton } from "../../components/common/ActionPillButton";
import { AppShell } from "../../components/layout/AppShell";
import { useAppStore } from "../../store/useAppStore";
import { api, ApiError } from "../../services/api";
import { decodeAnswers, independentAttempt, saveAnswers } from "../../services/adaptive";
import {
  getAttempt,
  recentAttempts,
  submitAttempt,
  type Attempt,
  type AttemptSummary,
} from "../../services/practice";
import { appLocation } from "../../services/routes";
import { useSessionSubject } from "../auth/AuthGate";
import { SaveWord, type Word } from "./Vocabulary";

type Passage = {
  id: string;
  versionId: string;
  type: "READING" | "LISTENING";
  durationMs?: number;
  audioHash?: string;
  track: string;
  title: string;
  prompt: string;
  minutes: number;
  source: { label: string; attribution: string };
  questions: { id: string; prompt: string; choices: string[] }[];
};
type Review = {
  questionId: string;
  answer: number;
  quote: string;
  cue: number;
  kind: "PARAPHRASE" | "DISTRACTOR";
  explanation: string;
  answered: boolean;
  correct: boolean;
};
type Outcome = {
  id: string;
  attemptId: string;
  status: string;
  feedback: {
    readingReview?: Review[];
    vocabulary?: Word[];
    listeningReview?: Review[];
    transcript?: Cue[];
  } | null;
};
function passage(value: unknown, listening: boolean): Passage {
  const p = value as Passage;
  if (
    p?.type !== (listening ? "LISTENING" : "READING") ||
    (listening && (!p.durationMs || !p.audioHash || "transcript" in p || "wave" in p)) ||
    !p.prompt?.trim() ||
    !p.questions?.length ||
    p.questions.some(
      (q) =>
        !q.id ||
        !q.prompt ||
        !Array.isArray(q.choices) ||
        q.choices.length < 2 ||
        "answer" in q ||
        "explanation" in q,
    )
  )
    throw new Error("This exercise is unavailable.");
  return p;
}
export function ListeningPractice() {
  return <ReadingPractice listening />;
}
export function ReadingPractice({ listening = false }: { listening?: boolean }) {
  const title = listening ? "Listening Studio" : "Reading Studio";
  const { locationKey, profile } = useAppStore();
  const location = appLocation(locationKey);
  const subject = useSessionSubject();
  return (
    <AppShell
      coachContext={title}
      referenceTopic={
        !location.attemptId
          ? listening
            ? "Listening for detail"
            : "Reading for evidence"
          : undefined
      }
      coachInsightTitle={tr("Find the evidence")}
      coachInsightBody={
        listening
          ? "Listen for the details. Replay individual lines after submission."
          : "Choose an answer independently. After submission, compare it with the passage and save useful words."
      }
    >
      {!location.attemptId && (
        <StudioHeading
          title={tr(title)}
          subtitle={
            profile.examTrack +
            " · " +
            (listening ? tr("Listening practice") : tr("Passage practice"))
          }
        />
      )}
      {location.invalidResource ? (
        <p role="alert">{tr("Invalid practice link.")}</p>
      ) : location.attemptId ? (
        <Reader
          listening={listening}
          key={title + subject + location.attemptId}
          id={location.attemptId}
        />
      ) : (
        <Library
          listening={listening}
          key={title + subject + profile.examTrack}
          track={profile.examTrack}
        />
      )}
    </AppShell>
  );
}
function Library({ track, listening }: { track: string; listening: boolean }) {
  const type = listening ? "LISTENING" : "READING";
  const noun = listening ? "recordings" : "passages";

  const { navigate } = useAppStore();
  const [items, setItems] = useState<Passage[]>([]),
    [history, setHistory] = useState<AttemptSummary[]>([]);
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(true),
    [retry, setRetry] = useState(0);
  const [cursor, setCursor] = useState(""),
    [next, setNext] = useState<string | null>(null);
  const intent = useRef<{ version: string; session: string; attempt: string } | null>(null);
  useEffect(() => {
    const c = new AbortController();
    setBusy(true);
    setError("");
    setItems([]);
    setNext(null);
    Promise.allSettled([
      api<{ items: Passage[]; nextCursor: string | null }>(
        "/content/items?" + new URLSearchParams({ type, track, ...(cursor ? { cursor } : {}) }),
        { signal: c.signal },
      ).then((p) => {
        if (!c.signal.aborted) {
          setItems(p.items.map((item) => passage(item, listening)));
          setNext(p.nextCursor);
        }
      }),
      recentAttempts(c.signal).then((rows) => {
        if (!c.signal.aborted) setHistory(rows.filter((r) => r.contentType === type));
      }),
    ]).then((results) => {
      if (c.signal.aborted) return;
      setBusy(false);
      for (const r of results) if (r.status === "rejected") setError(r.reason.message);
    });
    return () => c.abort();
  }, [track, cursor, retry, type, listening]);
  async function start(p: Passage) {
    setBusy(true);
    setError("");
    if (intent.current?.version !== p.versionId)
      intent.current = {
        version: p.versionId,
        session: crypto.randomUUID(),
        attempt: crypto.randomUUID(),
      };
    try {
      const a = await independentAttempt(p.track, p.id, p.versionId, intent.current);
      navigate(listening ? "listening-studio" : "reading-studio", { attempt: a.id });
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  return (
    <section className="reading-stack">
      <p className="text-sm text-[#52627c]">
        {listening
          ? tr("Replay each answer with the transcript after submission.")
          : tr("Review evidence and vocabulary after submission.")}
      </p>
      {error && (
        <p role="alert">
          {error}{" "}
          <button className="ui-button" onClick={() => setRetry((n) => n + 1)}>
            {tr("Refresh library")}
          </button>
        </p>
      )}
      {busy && <p role="status">{tr("Loading practice…")}</p>}
      {!busy && !error && !items.length && (
        <div className="ui-surface reading-stack studio-empty">
          <img
            src={`/study/skill_${listening ? "listening" : "reading"}_cutout.png`}
            alt=""
            className="mx-auto h-36 object-contain"
          />
          <h2>
            {tr("No reviewed")} {tr(noun)} {tr("yet")}
          </h2>
          <p>
            {tr("Published")} {tr(noun)} {tr("for your track will appear here.")}
          </p>
          <ActionPillButton href="#learning-hub">{tr("Back to Learning Hub")}</ActionPillButton>
        </div>
      )}
      {items.map((p) => (
        <article key={p.versionId} className="ui-surface reading-row">
          <div>
            <h2>{p.title}</h2>
            <p>
              <Clock3 size={15} aria-hidden="true" /> {p.minutes} {tr("min ·")} {p.questions.length}{" "}
              {p.questions.length === 1 ? "question" : tr("questions")}
            </p>
          </div>
          <ActionPillButton disabled={busy} onClick={() => start(p)}>
            {listening ? tr("Start listening") : tr("Start passage")}
          </ActionPillButton>
        </article>
      ))}
      <div className="flex flex-wrap gap-md">
        {cursor && (
          <button className="ui-button" onClick={() => setCursor("")}>
            {tr("First page")}
          </button>
        )}
        {next && (
          <button className="ui-button" onClick={() => setCursor(next)}>
            {tr("More")} {tr(noun)}
          </button>
        )}
      </div>
      {!!history.length && <h2>{tr("Recent attempts")}</h2>}
      {history.map((a) => (
        <article key={a.id} className="ui-surface reading-row">
          <div>
            <h3>{a.title}</h3>
            <p>{new Date(a.startedAt).toLocaleString()}</p>
          </div>
          <button
            className="ui-button"
            disabled={busy}
            onClick={() =>
              navigate(listening ? "listening-studio" : "reading-studio", { attempt: a.id })
            }
          >
            {a.state === "DRAFT" ? "Resume" : tr("Review")}
          </button>
        </article>
      ))}
    </section>
  );
}
function Reader({ id, listening }: { id: string; listening: boolean }) {
  const player = useRef<Replay>(null);
  const [attempt, setAttempt] = useState<Attempt | null>(null),
    [answers, setAnswers] = useState<Record<string, number>>({});
  const [outcome, setOutcome] = useState<Outcome | null>(null),
    [highlight, setHighlight] = useState("");
  const [paragraph, setParagraph] = useState<number>();
  const [busy, setBusy] = useState(false),
    [dirty, setDirty] = useState(false),
    [assisted, setAssisted] = useState(false);
  const [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  const [hint, setHint] = useState<"unused" | "open" | "closed">("unused");
  const { navigate, profile, vietnamese: vi } = useAppStore();
  const submitKey = useRef({ revision: -1, key: "" });
  const words = useRef<(HTMLDivElement | null)[]>([]);
  const mark = useRef<HTMLElement>(null);
  useEffect(() => {
    const c = new AbortController();
    let timer: ReturnType<typeof setTimeout>,
      polls = 0;
    setError("");
    setOutcome(null);
    setHighlight("");
    setAttempt(null);
    async function poll(p: Passage) {
      try {
        const value = await api<Outcome>("/assessments/by-attempt/" + id, { signal: c.signal });
        if (c.signal.aborted) return;
        if (value.attemptId !== id) throw new Error("Assessment mismatch.");
        if (value.status === "COMPLETED") {
          const rows = listening ? value.feedback?.listeningReview : value.feedback?.readingReview;
          const cues = value.feedback?.transcript;
          if (
            !rows ||
            rows.length !== p.questions.length ||
            (listening
              ? !validTranscript(cues, p.durationMs!)
              : !Array.isArray(value.feedback?.vocabulary) ||
                value.feedback.vocabulary.some(
                  (w) => !w.lemma || !w.sense || !w.context || !p.prompt.includes(w.context),
                )) ||
            p.questions.some((q) => {
              const row = rows.find((r) => r.questionId === q.id);
              return (
                !row ||
                (listening
                  ? !Number.isInteger(row.cue) || !cues?.[row.cue]
                  : !row.quote || !p.prompt.includes(row.quote)) ||
                !Number.isInteger(row.answer) ||
                q.choices[row.answer] === undefined
              );
            })
          )
            throw new Error("Practice feedback is unavailable. Check the saved result later.");
          setOutcome(value);
          return;
        }
        if (!["QUEUED", "RUNNING", "WAITING"].includes(value.status))
          throw new Error("This assessment needs attention. Your answers are saved.");
      } catch (e) {
        if (c.signal.aborted) return;
        if (!(e instanceof ApiError && e.status === 404)) {
          setError((e as Error).message);
          return;
        }
      }
      if (++polls < 20) timer = setTimeout(() => void poll(p), 2000);
      else setError("Your answers are saved. Check the assessment again later.");
    }
    getAttempt(id, c.signal)
      .then((a) => {
        if (c.signal.aborted) return;
        if (a.id !== id) throw new Error("Attempt mismatch.");
        const p = passage(a.content, listening);
        const saved = decodeAnswers(a.text);
        setAnswers(saved.answers);
        setAssisted(saved.assisted);
        setDirty(false);
        setAttempt(a);
        if (a.state === "SUBMITTED") void poll(p);
      })
      .catch((e) => {
        if (!c.signal.aborted) setError(e.message);
      });
    return () => {
      c.abort();
      clearTimeout(timer);
    };
  }, [id, retry, listening]);
  useEffect(() => {
    if (!dirty) return;
    const guard = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);
  async function persist(submit: boolean) {
    if (!attempt || busy) return;
    if (
      submit &&
      !window.confirm(tr("Submit your answers? Unanswered questions will be marked as skipped."))
    )
      return;
    setBusy(true);
    setError("");
    try {
      const a =
        dirty || !attempt.text ? await saveAnswers(attempt, answers, assisted, "") : attempt;
      setAttempt(a);
      setDirty(false);
      if (submit) {
        if (submitKey.current.revision !== a.revision)
          submitKey.current = { revision: a.revision, key: crypto.randomUUID() };
        await submitAttempt(a.id, submitKey.current.key, a.revision);
        setRetry((n) => n + 1);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const p = attempt && passage(attempt.content, listening),
    submitted = attempt?.state === "SUBMITTED";
  const start = p && highlight ? p.prompt.indexOf(highlight) : -1;
  const rows = listening ? outcome?.feedback?.listeningReview : outcome?.feedback?.readingReview;
  return (
    <section className="reading-stack">
      <div className="reading-nav">
        <div className="studio-heading">
          <button
            type="button"
            className="studio-back"
            aria-label={listening ? tr("All recordings") : tr("All passages")}
            disabled={busy}
            onClick={() => {
              if (!dirty || window.confirm(tr("Leave without saving your latest answers?")))
                navigate(listening ? "listening-studio" : "reading-studio");
            }}
          >
            {" "}
            <ArrowLeft size={17} />{" "}
          </button>
          <div>
            <p>
              {profile.examTrack} · {listening ? tr("Listening practice") : tr("Passage practice")}
            </p>
            <h1>{tr(listening ? "Listening Studio" : "Reading Studio")}</h1>
          </div>
        </div>
        {p && (
          <strong
            role="status"
            className="flex flex-wrap items-center gap-3 text-sm font-medium text-[#52627c]"
          >
            {rows
              ? rows.filter((r) => r.correct).length + " / " + rows.length + " correct"
              : submitted
                ? "Submitted"
                : Object.keys(answers).length + " / " + p.questions.length + " answered"}
            {!submitted && (
              <progress
                aria-label={vi ? "Đã chọn" : "Questions answered"}
                max={p.questions.length}
                value={Object.keys(answers).length}
                className="studio-answer-progress"
              />
            )}
            {!listening && !submitted && (
              <button
                className="studio-hint"
                type="button"
                aria-pressed={hint === "open"}
                disabled={busy}
                onClick={() => {
                  if (hint === "unused") {
                    setAssisted(true);
                    setDirty(true);
                  }
                  setHint(hint === "open" ? "closed" : "open");
                }}
              >
                <MessageSquare size={15} />
                {vi ? "Gợi ý" : "Hint"}
              </button>
            )}
          </strong>
        )}
      </div>
      {hint === "open" && !submitted && (
        <p role="status">
          {vi
            ? "Tìm từ khóa trong câu hỏi và đối chiếu ý nghĩa với đoạn văn."
            : "Find the key words in the question and compare their meaning with the passage."}
        </p>
      )}
      {error && (
        <p role="alert">
          {error}{" "}
          <button
            className="ui-button"
            onClick={() => {
              if (!dirty || confirm(tr("Discard local changes and reload the saved answers?")))
                setRetry((n) => n + 1);
            }}
          >
            {tr("Reload saved state")}
          </button>
        </p>
      )}
      {!error && !attempt && <p role="status">{tr("Opening exercise…")}</p>}
      {submitted && rows && (
        <details className="ui-surface p-md">
          <summary className="font-semibold cursor-pointer">
            {tr("Review by question type")}
          </summary>
          {(["PARAPHRASE", "DISTRACTOR"] as const).map((kind) => {
            const group = rows.filter((r) => r.kind === kind);
            if (!group.length) return null;
            return (
              <p key={kind} className="mt-sm">
                <strong>
                  {kind === "PARAPHRASE" ? "Paraphrases" : "Distractors"} ·{" "}
                  {group.filter((r) => r.correct).length}/{group.length}
                </strong>{" "}
                ·{" "}
                {kind === "PARAPHRASE"
                  ? "Match the meaning even if the wording changes."
                  : "Check whether a later detail changes the first impression."}{" "}
                {group.some((r) => !r.correct) &&
                  "Revisit questions " +
                    rows
                      .map((r, i) => (r.kind === kind && !r.correct ? i + 1 : null))
                      .filter(Boolean)
                      .join(", ") +
                    "."}
              </p>
            );
          })}
        </details>
      )}
      {submitted && !rows && !error && <p role="status">{tr("Checking answers…")}</p>}
      {attempt && p && (
        <div className={listening ? "reading-grid listening-panel" : "reading-grid"}>
          {listening ? (
            <ListeningPlayer
              player={player}
              title={p.title}
              id={p.id}
              versionId={p.versionId}
              cues={outcome?.feedback?.transcript}
            >
              <p>{p.prompt}</p>
              <small>
                {p.source?.label} {p.source?.attribution}
              </small>
              {outcome && <AddWord vietnamese={vi} skill="Listening" />}
            </ListeningPlayer>
          ) : (
            <article className="ui-surface reading-stack reading-passage">
              <h2>{p.title}</h2>
              {start < 0 ? (
                <div className="grid gap-3">
                  {p.prompt
                    .split(/\n\s*\n/)
                    .filter((part) => part.trim())
                    .map((part, i) => (
                      <button
                        className="studio-paragraph"
                        type="button"
                        key={i}
                        aria-pressed={paragraph === i}
                        onClick={() => setParagraph(paragraph === i ? undefined : i)}
                      >
                        <span>
                          {vi ? "Đoạn" : "Paragraph"} {i < 26 ? String.fromCharCode(65 + i) : i + 1}
                        </span>
                        {part}
                      </button>
                    ))}
                </div>
              ) : (
                <p>
                  {start < 0 ? (
                    p.prompt
                  ) : (
                    <>
                      {p.prompt.slice(0, start)}
                      <mark ref={mark} tabIndex={-1}>
                        {highlight}
                      </mark>
                      {p.prompt.slice(start + highlight.length)}
                    </>
                  )}
                </p>
              )}
              {outcome && <AddWord vietnamese={vi} skill="Reading" />}
              <small>
                {p.source?.label} {p.source?.attribution}
              </small>
              {outcome?.feedback?.vocabulary && (
                <div className="flex flex-wrap gap-sm" aria-label={tr("Passage vocabulary")}>
                  {outcome.feedback.vocabulary.map((word, index) => (
                    <button
                      key={index}
                      className="ui-button"
                      onClick={() => {
                        words.current[index]?.focus();
                        words.current[index]?.scrollIntoView({ block: "center" });
                      }}
                    >
                      {word.lemma}
                    </button>
                  ))}
                </div>
              )}
            </article>
          )}
          <div className="reading-stack studio-questions">
            {p.questions.map((q, i) => {
              const review = rows?.find((r) => r.questionId === q.id);
              return (
                <article className="ui-surface reading-stack" key={q.id}>
                  <fieldset disabled={busy || submitted}>
                    <legend>
                      <span>{i + 1}.</span> {q.prompt}
                    </legend>
                    <div className="studio-choices">
                      {q.choices.map((choice, j) => (
                        <label className="reading-choice" key={j}>
                          <input
                            type="radio"
                            name={q.id}
                            checked={answers[q.id] === j}
                            onChange={() => {
                              setAnswers({ ...answers, [q.id]: j });
                              setDirty(true);
                            }}
                          />
                          {choice}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  {review && (
                    <div className="reading-evidence">
                      <strong>
                        {!review.answered
                          ? tr("Skipped")
                          : review.correct
                            ? "Correct"
                            : "Incorrect"}{" "}
                        · {q.choices[review.answer]}
                      </strong>
                      <p>{review.explanation}</p>
                      {listening ? (
                        <button
                          className="ui-button"
                          onClick={() => player.current?.play(review.cue)}
                        >
                          {tr("Replay evidence")}
                        </button>
                      ) : (
                        <>
                          <button
                            className="ui-button"
                            onClick={() => {
                              setHighlight(review.quote);
                              requestAnimationFrame(() => {
                                mark.current?.focus();
                                mark.current?.scrollIntoView({ block: "center" });
                              });
                            }}
                          >
                            {tr("Show evidence")}
                          </button>
                          <p>
                            {review.kind === "PARAPHRASE" ? tr("Paraphrase") : tr("Distractor")} · “
                            {review.quote}”
                          </p>
                        </>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
            {!submitted && (
              <div className="ui-surface reading-stack">
                <label>
                  <input
                    type="checkbox"
                    checked={assisted}
                    disabled={busy || hint !== "unused" || decodeAnswers(attempt.text).assisted}
                    onChange={(e) => {
                      setAssisted(e.target.checked);
                      setDirty(true);
                    }}
                  />{" "}
                  {tr("I used help on this")} {listening ? "recording" : "passage"}
                </label>
                <p role="status">
                  {dirty
                    ? tr("Unsaved changes")
                    : attempt.text
                      ? tr("Answers saved")
                      : tr("Choose one answer per question.")}
                </p>
                <div className="flex flex-wrap gap-md">
                  <button
                    className="ui-button"
                    disabled={!dirty || busy}
                    onClick={() => persist(false)}
                  >
                    {tr("Save draft")}
                  </button>
                  <ActionPillButton
                    disabled={busy || !Object.keys(answers).length}
                    onClick={() => persist(true)}
                  >
                    {tr("Submit answers")}
                  </ActionPillButton>
                </div>
              </div>
            )}
            {!listening && outcome?.feedback?.vocabulary && (
              <>
                <h2>{tr("Vocabulary")}</h2>
                {outcome.feedback.vocabulary.map((word, index) => (
                  <div
                    className="reading-word"
                    tabIndex={-1}
                    ref={(el) => {
                      words.current[index] = el;
                    }}
                    key={index}
                  >
                    <SaveWord word={word} index={index} evaluationId={outcome.id} />
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
