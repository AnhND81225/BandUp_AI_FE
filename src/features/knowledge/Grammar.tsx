import { StudyStudio } from "./StudyStudio";
import { useEffect, useState } from "react";
import { useAppStore } from "../../store/useAppStore";
import { api } from "../../services/api";
import { independentAttempt, bankAttemptKey } from "../../services/adaptive";
import { sessionRecovery } from "../../services/recoveryStorage";
import { useSessionSubject } from "../auth/AuthGate";
import { ActionPillButton } from "../../components/common/ActionPillButton";

interface Lesson {
  id: string;
  versionId: string;
  title: string;
  track: string;
  skillId: string;
  attribution: string;
  lesson: {
    topic: string;
    rule: string;
    example: string;
    sentence: string;
    correction: string;
    explanation: string;
  };
}
export function GrammarLink({ skill }: { skill: string }) {
  if (!["grammar.tense", "grammar.agreement", "grammar.articles"].includes(skill)) return null;
  return (
    <a className="ui-button" href={"#knowledge-hub?grammar=" + skill}>
      Practise {skill === "grammar.tense" ? "verb tenses" : skill.split(".")[1]}
    </a>
  );
}
export function Grammar({ track, focus }: { track: string; focus: string }) {
  const [rows, setRows] = useState<Lesson[]>(),
    [selected, setSelected] = useState(""),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    setError("");
    api<Lesson[]>("/content/grammar?track=" + encodeURIComponent(track), { signal: c.signal })
      .then((data) => {
        if (!c.signal.aborted) {
          setRows(data);
          setSelected((data.find((row) => row.skillId === focus) ?? data[0])?.versionId ?? "");
        }
      })
      .catch((e) => {
        if (!c.signal.aborted) setError(e.message);
      });
    return () => c.abort();
  }, [track, focus, retry]);
  if (error)
    return (
      <p role="alert">
        {error}{" "}
        <button className="ui-button" onClick={() => setRetry(retry + 1)}>
          Retry grammar
        </button>
      </p>
    );
  if (!rows) return <p role="status">Loading lessons…</p>;
  const row = rows.find((v) => v.versionId === selected);
  if (!row) return <p>No reviewed grammar lessons for {track} yet.</p>;
  return (
    <StudyStudio
      lessons
      items={rows.map((r) => r.title)}
      index={rows.indexOf(row)}
      choose={(i) => setSelected(rows[i].versionId)}
    >
      {focus && !rows.some((r) => r.skillId === focus) && (
        <p>No lesson for this skill yet. Explore another topic below.</p>
      )}
      <Exercise key={row.versionId} row={row} />
    </StudyStudio>
  );
}
function Exercise({ row }: { row: Lesson }) {
  const { navigate } = useAppStore(),
    subject = useSessionSubject();
  const [answer, setAnswer] = useState(""),
    [shown, setShown] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const lesson = row.lesson;
  async function start() {
    setBusy(true);
    setError("");
    try {
      const attempt = await independentAttempt(row.track, row.id, row.versionId, {
        session: crypto.randomUUID(),
        attempt: crypto.randomUUID(),
      });
      sessionRecovery.setItem(bankAttemptKey(subject), attempt.id);
      navigate("diagnostic");
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  return (
    <>
      <span className="study-topic">{row.track} · Grammar</span>
      <h2>{row.title}</h2>
      <p>{lesson.rule}</p>
      <blockquote>{lesson.example}</blockquote>
      <strong className="study-rule">Guided correction</strong>
      <p>{lesson.sentence}</p>
      <label>
        Your rewrite
        <textarea
          className="ui-control w-full"
          maxLength={500}
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
        />
      </label>
      {!shown ? (
        <button className="ui-button" disabled={!answer.trim()} onClick={() => setShown(true)}>
          Compare with example
        </button>
      ) : (
        <div className="rounded-xl bg-[#FAEDCF] p-md">
          <strong>{lesson.correction}</strong>
          <p>{lesson.explanation}</p>
        </div>
      )}
      <p className="study-note">Only the independent check contributes to My Progress.</p>
      <ActionPillButton disabled={busy} onClick={start}>
        Start independent check
      </ActionPillButton>
      {error && <p role="alert">{error}</p>}
      <small>{row.attribution}</small>
    </>
  );
}
