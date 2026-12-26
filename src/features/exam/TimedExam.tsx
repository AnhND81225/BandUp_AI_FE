import { tr } from "../../i18n";
import { useState, useEffect, useRef } from "react";
import { Clock3, Headphones, BookOpen } from "lucide-react";
import { api, ApiError } from "../../services/api";
import { useAppStore } from "../../store/useAppStore";
import { ActionPillButton } from "../../components/common/ActionPillButton";
import { ListeningPlayer } from "../listening/ListeningPlayer";
import "../reading/reading.css";
import "./exam.css";
import { ExamResponse } from "./ExamResponse";
type RefItem = {
  id: string;
  versionId: string;
  title: string;
  type: "LISTENING" | "READING" | "WRITING" | "SPEAKING";
};
export type Blueprint = {
  id: string;
  title: string;
  track: string;
  minutes: number;
  sections: RefItem[];
  state: string;
  evidence?: string;
};
export type Summary = {
  id: string;
  track: string;
  title: string;
  startedAt: string;
  expiresAt: string;
  serverNow: string;
  state: "ACTIVE" | "EXPIRED" | "SUBMITTED";
};
type Section = {
  position: number;
  revision: number;
  answers: Record<string, number>;
  content: RefItem & {
    prompt: string;
    source?: { label: string; attribution: string };
    questions: { id: string; prompt: string; choices: string[] }[];
  };
};
type Result = { attemptId: string; total: number; answered: number; type: RefItem["type"] };
type Exam = Summary & { sectionCount?: number; section?: Section; results?: Result[] };
const base = "/practice/exams";
export function TimedExam({ id }: { id: string }) {
  const { navigate } = useAppStore();
  const [exam, setExam] = useState<Exam>(),
    [error, setError] = useState(""),
    [reload, setReload] = useState(0);
  const [busy, setBusy] = useState(false),
    [remaining, setRemaining] = useState(0);
  const [savingDraft, setSavingDraft] = useState(false);
  const deadline = useRef(0);
  const intent = useRef({ token: "", key: "" });
  function accept(data: Exam) {
    if (data.id !== id || (data.state === "ACTIVE" && !data.section))
      throw new Error("Unable to verify exam state.");
    const ms = Date.parse(data.expiresAt) - Date.parse(data.serverNow);
    deadline.current = performance.now() + ms;
    setRemaining(Math.max(0, Math.ceil(ms / 1000)));
    setExam(data);
  }
  useEffect(() => {
    const c = new AbortController();
    setError("");
    setExam(undefined);
    api<Exam>(base + "/" + id, { signal: c.signal })
      .then((data) => {
        if (!c.signal.aborted) accept(data);
      })
      .catch((err) => {
        if (!c.signal.aborted) setError(err.message);
      });
    return () => c.abort();
  }, [id, reload]);
  useEffect(() => {
    if (exam?.state !== "ACTIVE") return;
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline.current - performance.now()) / 1000));
      setRemaining(left);
      if (!left && !busy && !error) {
        clearInterval(timer);
        setReload((n) => n + 1);
      }
    }, 250);
    return () => clearInterval(timer);
  }, [exam, busy, error]);
  async function change(
    section: Section,
    answers?: Record<string, number>,
    response?: { writing?: string; mediaId?: string },
  ) {
    if (busy || error || !remaining) return;
    const submit = !answers;
    if (
      submit &&
      !window.confirm(
        section.position === 1
          ? "Lock Listening and continue to Reading? You cannot return."
          : section.position < (exam?.sectionCount ?? 2)
            ? "Lock this section and continue? You cannot return."
            : "Finish this exam? Unanswered questions will be skipped.",
      )
    )
      return;
    if (answers && exam && section.position <= 2)
      setExam({ ...exam, section: { ...section, answers } });
    const token = section.position + "-" + section.revision;
    if (intent.current.token !== token) intent.current = { token, key: crypto.randomUUID() };
    setSavingDraft(!submit && section.position === 3);
    setBusy(true);
    try {
      const data = await api<Exam>(
        base + "/" + id + "/sections/" + section.position + (submit ? "/submit" : ""),
        {
          method: submit ? "POST" : "PATCH",
          headers: submit ? { "Idempotency-Key": intent.current.key } : {},
          body: JSON.stringify({
            answers: section.position > 2 ? {} : (answers ?? section.answers),
            ...response,
            expectedRevision: section.revision,
          }),
        },
      );
      accept(data);
      if (submit) window.scrollTo(0, 0);
    } catch (err) {
      if (err instanceof ApiError && err.problem.code === "EXAM_DEADLINE_EXPIRED")
        setReload((n) => n + 1);
      else setError((err as Error).message);
    } finally {
      setSavingDraft(false);
      setBusy(false);
    }
  }
  const section = exam?.section,
    content = section?.content;
  return (
    <main className="timed-room reading-stack">
      <header className="ui-surface reading-row">
        <button
          className="ui-button"
          disabled={busy}
          onClick={() => {
            if (!section || confirm("Leave this exam? The timer will keep running."))
              navigate("exam-center");
          }}
        >
          {tr("Exam Center")}
        </button>
        <h1>{exam?.title ?? "Timed practice"}</h1>
        {section && (
          <strong role="timer">
            <Clock3 size={18} />
            {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}
          </strong>
        )}
      </header>
      {error && (
        <p role="alert">
          {error}{" "}
          <button className="ui-button" onClick={() => setReload((n) => n + 1)}>
            {tr("Reload saved exam")}
          </button>
        </p>
      )}
      {!error && !exam && <p role="status">{tr("Checking saved exam…")}</p>}
      {section && content && (
        <>
          <div className="reading-row">
            <h2>
              {tr("Section")} {section.position} of {exam?.sectionCount ?? 2} ·{" "}
              {content.type[0] + content.type.slice(1).toLowerCase()}
            </h2>
            <span role="status">
              {busy
                ? tr("Saving…")
                : error
                  ? "Save unconfirmed"
                  : section.position > 2
                    ? Object.keys(section.answers).length
                      ? "Response saved"
                      : "No saved response"
                    : Object.keys(section.answers).length +
                      " / " +
                      content.questions.length +
                      " saved"}
            </span>
          </div>
          <div className="reading-grid" key={section.position}>
            <article className="ui-surface reading-stack reading-passage listening-panel">
              <h2>{content.title}</h2>
              <p>{content.prompt}</p>
              {content.type === "LISTENING" && (
                <ListeningPlayer id={content.id} versionId={content.versionId} player={null} exam />
              )}
              <small>
                {content.source?.label} {content.source?.attribution}
              </small>
            </article>
            <section className="ui-surface reading-stack">
              {section.position > 2 ? (
                <ExamResponse
                  id={id}
                  speaking={section.position === 4}
                  savingDraft={savingDraft && !!remaining}
                  saved={section.answers as unknown as { writing?: string; mediaId?: string }}
                  disabled={busy || !!error || !remaining}
                  onChange={(value, submit) => change(section, submit ? undefined : {}, value)}
                />
              ) : (
                <>
                  {" "}
                  {content.questions.map((q, i) => (
                    <fieldset key={q.id} disabled={busy || !!error || !remaining}>
                      <legend>
                        {i + 1}. {q.prompt}
                      </legend>
                      {q.choices.map((choice, j) => (
                        <label className="reading-choice" key={j}>
                          <input
                            type="radio"
                            name={q.id}
                            checked={section.answers[q.id] === j}
                            onChange={() => change(section, { ...section.answers, [q.id]: j })}
                          />
                          {choice}
                        </label>
                      ))}
                    </fieldset>
                  ))}
                  <ActionPillButton
                    disabled={busy || !!error || !remaining}
                    onClick={() => change(section)}
                  >
                    {section.position === 1
                      ? "Submit Listening"
                      : exam?.sectionCount === 4
                        ? "Submit Reading"
                        : "Finish exam"}
                  </ActionPillButton>
                </>
              )}
            </section>
          </div>
        </>
      )}
      {exam && exam.state !== "ACTIVE" && exam.results && (
        <Results exam={exam} results={exam.results} />
      )}
    </main>
  );
}
function Results({ exam, results }: { exam: Exam; results: Result[] }) {
  const { navigate } = useAppStore();
  const [scores, setScores] = useState<(number | string)[]>([]),
    [reload, setReload] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    Promise.all(
      results.map(async (r) => {
        if (r.type === "WRITING" || r.type === "SPEAKING")
          return r.answered ? "Submitted · unscored" : "Skipped";
        try {
          const data = await api<{
            status: string;
            attemptId: string;
            feedback?: Record<string, { correct: boolean }[]>;
          }>("/assessments/by-attempt/" + r.attemptId, { signal: c.signal });
          if (data.attemptId !== r.attemptId) return "Unavailable";
          if (data.status !== "COMPLETED")
            return ["QUEUED", "WAITING", "RUNNING"].includes(data.status)
              ? "Pending"
              : "Needs review";
          const rows =
            data.feedback?.[r.type === "LISTENING" ? "listeningReview" : "readingReview"];
          return Array.isArray(rows) &&
            rows.length === r.total &&
            rows.every((row) => typeof row.correct === "boolean")
            ? rows.filter((row) => row.correct).length
            : "Unavailable";
        } catch (e) {
          return e instanceof ApiError && e.status === 404 ? "Pending" : "Unavailable";
        }
      }),
    ).then((rows) => {
      if (!c.signal.aborted) setScores(rows);
    });
    return () => c.abort();
  }, [results, reload]);
  const sections = results.flatMap((r, i) => {
    const score = scores[i];
    return (r.type === "READING" || r.type === "LISTENING") &&
      typeof score === "number" &&
      r.total > 0
      ? [{ type: r.type, score, total: r.total }]
      : [];
  });
  const complete = sections.length === 2;
  const review = complete
    ? sections
        .filter((s) => s.score < s.total)
        .sort((a, b) => a.score / a.total - b.score / b.total)[0]
    : undefined;
  return (
    <section className="ui-surface timed-list">
      <h2>{exam.state === "EXPIRED" ? "Time up" : "Exam submitted"}</h2>
      <p>
        {new Date(exam.startedAt).toLocaleString()} · {exam.track}
      </p>
      {results.map((r, i) => {
        if (r.type === "WRITING" || r.type === "SPEAKING")
          return (
            <div key={r.attemptId}>
              {r.type === "WRITING" ? "Writing" : "Speaking"} · {scores[i] ?? "Checking…"}
            </div>
          );
        const listening = r.type === "LISTENING",
          Icon = listening ? Headphones : BookOpen;
        return (
          <div className="reading-row" key={r.attemptId}>
            <div>
              <h3>
                <Icon size={18} />
                {listening ? "Listening" : "Reading"} ·{" "}
                {typeof scores[i] === "number"
                  ? scores[i] + " / " + r.total + " correct"
                  : (scores[i] ?? "Checking…")}
              </h3>
              <p>
                {r.total - r.answered} {tr("skipped")}
              </p>
            </div>
            {typeof scores[i] === "number" && (
              <button
                className="ui-button"
                onClick={() =>
                  navigate(listening ? "listening-studio" : "reading-studio", {
                    attempt: r.attemptId,
                  })
                }
              >
                {tr("Review")} {listening ? "Listening" : "Reading"}
              </button>
            )}
          </div>
        );
      })}
      {complete ? (
        <strong>
          {sections.reduce((n, v) => n + v.score, 0)} / {sections.reduce((n, r) => n + r.total, 0)}{" "}
          {results.length === 2 ? "correct overall" : "correct in Reading and Listening"}
        </strong>
      ) : (
        <button className="ui-button" onClick={() => setReload((n) => n + 1)}>
          {tr("Refresh exam results")}
        </button>
      )}
      <p>
        {review && (
          <span>
            {tr("Start with")} {review.type === "READING" ? "Reading" : "Listening"}
            {tr(". Review")} {review.total - review.score} {tr("missed or skipped")}{" "}
            {review.total - review.score === 1 ? "question" : tr("questions")}{" "}
            {tr("before the next timed session.")}{" "}
          </span>
        )}
        <a href="#today" className="ui-button">
          {tr("Return to Learning Journey")}
        </a>
      </p>
      <p>
        {tr(
          "Practice results only. Writing and Speaking are unscored. IELTS readiness cannot be determined.",
        )}
      </p>
    </section>
  );
}
