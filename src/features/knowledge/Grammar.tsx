import { tr } from "../../i18n";
import { GrammarDrills } from "./GrammarDrills";
import { AskCoach } from "./LanguageTools";
import { BookOpenText, PencilLine, CircleCheck, Columns2 } from "lucide-react";
import { StudyStudio } from "./StudyStudio";
import { useEffect, useState, useRef } from "react";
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
  difficulty?: string;
  lesson: {
    topic: string;
    rule: string;
    example: string;
    sentence: string;
    correction: string;
    explanation: string;
  };
}
export function GrammarLink({ skill, compact = false }: { skill: string; compact?: boolean }) {
  if (!["grammar.tense", "grammar.agreement", "grammar.articles"].includes(skill)) return null;
  const label = "Practise " + (skill === "grammar.tense" ? "verb tenses" : skill.split(".")[1]);
  return (
    <a className="ui-button" aria-label={tr(label)} href={"#knowledge-hub?grammar=" + skill}>
      {compact ? tr("Practise") : tr(label)}
    </a>
  );
}
export function Grammar({ track, focus }: { track: string; focus: string }) {
  const [level, setLevel] = useState("");
  const [rows, setRows] = useState<Lesson[]>(),
    [selected, setSelected] = useState(""),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    setError("");
    setRows(undefined);
    setLevel("");
    api<Lesson[]>("/content/grammar?track=" + encodeURIComponent(track), { signal: c.signal })
      .then((data) => {
        if (!c.signal.aborted) {
          data.sort((a, b) => (a.difficulty ?? "").localeCompare(b.difficulty ?? ""));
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
          {tr("Retry grammar")}
        </button>
      </p>
    );
  if (!rows) return <p role="status">{tr("Loading lessons…")}</p>;
  if (focus.startsWith("grammar.") && !rows.some((r) => r.skillId === focus))
    return (
      <p role="status">
        {tr("No reviewed lesson for this topic yet.")}{" "}
        <a className="ui-button" href="#today">
          {tr("Return to Learning Journey")}
        </a>
      </p>
    );
  const levels = [...new Set(rows.map((r) => r.difficulty).filter(Boolean))];
  const list = rows.filter((r) => !level || r.difficulty === level);
  const row =
    list.find((v) => v.versionId === selected) ?? list.find((v) => v.skillId === focus) ?? list[0];
  if (!row)
    return (
      <p>
        {tr("No reviewed grammar lessons for")} {track} {tr("yet.")}
      </p>
    );
  return (
    <StudyStudio
      lessons
      items={list.map((r) => r.title)}
      index={list.indexOf(row)}
      choose={(i) => setSelected(list[i].versionId)}
    >
      {levels.length > 0 && (
        <label>
          {tr("Lesson level")}
          <select
            className="ui-control"
            value={level}
            onChange={(e) => {
              setLevel(e.target.value);
              setSelected("");
            }}
          >
            <option value="">{tr("All levels")}</option>
            {levels.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
      )}
      {focus && !list.some((r) => r.skillId === focus) && (
        <p>{tr("No lesson for this skill yet. Explore another topic below.")}</p>
      )}
      <Exercise key={row.versionId} row={row} />
      {list.indexOf(row) + 1 < list.length && (
        <ActionPillButton
          tone="secondary"
          onClick={() => setSelected(list[list.indexOf(row) + 1].versionId)}
        >
          {tr("Next lesson")}
        </ActionPillButton>
      )}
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
  const input = useRef<HTMLTextAreaElement>(null);
  const matches =
    answer.trim().replace(/\s+/g, " ") === lesson.correction.trim().replace(/\s+/g, " ");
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
      <div className="study-cover">
        <div className="study-topic">
          <BookOpenText size={17} aria-hidden />
          {row.track} {tr("· Grammar")}
        </div>
        <h2>{row.title}</h2>
        <p>{lesson.rule}</p>
        <div className="study-example">
          <span className="study-topic">{tr("Example")}</span>
          {lesson.example}
        </div>
      </div>
      <GrammarDrills key={row.versionId} lesson={lesson}>
        <div className="study-prompt">
          <h3>
            <PencilLine size={18} aria-hidden />
            {tr("Guided correction")}
          </h3>
          <p>{lesson.sentence}</p>
        </div>
        <label>
          {tr("Your rewrite")}
          <textarea
            ref={input}
            className="ui-control w-full"
            maxLength={500}
            rows={2}
            value={answer}
            placeholder={tr("Rewrite the sentence here")}
            onChange={(e) => {
              setAnswer(e.target.value);
              setShown(false);
            }}
          />
        </label>
        {!shown ? (
          <ActionPillButton disabled={!answer.trim()} onClick={() => setShown(true)}>
            {tr("Compare with example")}
          </ActionPillButton>
        ) : (
          <div className="study-result" data-match={matches}>
            <h3>
              {matches ? (
                <>
                  <CircleCheck size={18} aria-hidden />
                  {tr("Matches the example")}
                </>
              ) : (
                <>
                  <Columns2 size={18} aria-hidden />
                  {tr("Suggested rewrite")}
                </>
              )}
            </h3>
            <Correction original={lesson.sentence} model={lesson.correction} />
            <p>{lesson.explanation}</p>
            <ActionPillButton
              tone="secondary"
              onClick={() => {
                setShown(false);
                input.current?.select();
              }}
            >
              {tr("Try again")}
            </ActionPillButton>
          </div>
        )}
      </GrammarDrills>
      <AskCoach
        question={`Explain ${row.title} in my writing using a reviewed source and a short example.`}
      />
      <div className="study-actions study-check">
        <p className="study-note">{tr("Only the independent check counts toward My Progress.")}</p>
        <ActionPillButton tone={shown ? "dark" : "secondary"} disabled={busy} onClick={start}>
          {tr("Start independent check")}
        </ActionPillButton>
      </div>
      {error && <p role="alert">{error}</p>}
      {row.attribution && <small>{row.attribution}</small>}
    </>
  );
}

function Correction({ original, model }: { original: string; model: string }) {
  const before = original.trim().split(/\s+/);
  const after = model.trim().split(/\s+/);
  let start = 0,
    end = 0;
  const limit = Math.min(before.length, after.length);
  while (start < limit && before[start] === after[start]) start++;
  while (end < limit - start && before.at(-1 - end) === after.at(-1 - end)) end++;
  const change = (words: string[]) => words.slice(start, words.length - end).join(" ");
  return (
    <p className="study-diff">
      {after.slice(0, start).join(" ")}{" "}
      {change(before) && <del aria-hidden="true">{change(before)}</del>}{" "}
      {change(after) && <ins>{change(after)}</ins>} {after.slice(after.length - end).join(" ")}
    </p>
  );
}
