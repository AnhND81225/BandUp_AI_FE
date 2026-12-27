import { tr } from "../../i18n";
import { filterChecks, skillResults } from "../../services/diagnostic";
import { CoverageCheck } from "../dashboard/StudyFocus";
import { skillLabel } from "../mistakes/labels";
import { ActionPillButton } from "../../components/common/ActionPillButton";
import { ClipboardList, RefreshCw } from "lucide-react";
import { StatusBadge, displayLabel } from "../../components/common/StatusBadge";
import { sessionRecovery } from "../../services/recoveryStorage";
import { useEffect, useRef, useState } from "react";
import { AppShell } from "../../components/layout/AppShell";
import { useAppStore } from "../../store/useAppStore";
import { useSessionSubject } from "../auth/AuthGate";
import { api, ApiError } from "../../services/api";
import {
  adaptiveSelectionKey,
  getPlan,
  rememberAssignment,
  bankAttemptKey,
  independentAttempt,
  saveAnswers,
  decodeAnswers,
  bankOutcome,
  type BankContent,
  type BankOutcome,
} from "../../services/adaptive";
import { getAttempt, submitAttempt, type Attempt } from "../../services/practice";
import { catalogItem, type CatalogItem } from "../../services/content";
import { commandKey } from "../../services/ai";
function AssignedLessonLink({ attemptId }: { attemptId: string }) {
  const subject = useSessionSubject();
  const { navigate } = useAppStore();
  const [status, setStatus] = useState<"checking" | "ready" | "returning" | "failed">("checking");
  useEffect(() => {
    if (status === "ready" || status === "failed") return;
    const returning = status === "returning";
    const controller = new AbortController();
    async function check() {
      const key = adaptiveSelectionKey(subject);
      const raw = sessionRecovery.getItem(key);
      const saved = JSON.parse(raw ?? "null");
      if (saved?.attemptId !== attemptId || typeof saved.planId !== "string") return false;
      // Assessment can refresh other tasks while the learner reads the result.
      const plan = await getPlan(saved.planId, controller.signal);
      const task = plan.tasks.find(
        (t) => t.id === saved.taskId && t.attemptId === attemptId && t.state === "ACTIVE",
      );
      if (
        controller.signal.aborted ||
        !task ||
        plan.id !== saved.planId ||
        raw !== sessionRecovery.getItem(key)
      )
        return false;
      if (returning) {
        rememberAssignment(subject, plan, task);
        navigate("learning-session");
      }
      return true;
    }
    check()
      .catch(() => false)
      .then((ok) => {
        if (controller.signal.aborted) return;
        if (ok) setStatus("ready");
        else if (returning) setStatus("failed");
      });
    return () => controller.abort();
  }, [attemptId, subject, status, navigate]);
  if (status === "failed")
    return <p role="status">{tr("Check your current assignment in Learning Journey.")}</p>;
  if (status === "checking") return null;
  return (
    <ActionPillButton loading={status === "returning"} onClick={() => setStatus("returning")}>
      {tr("Return to assigned lesson")}
    </ActionPillButton>
  );
}

export function DiagnosticView() {
  const subject = useSessionSubject();
  const { profile, navigate } = useAppStore();
  const bankRequest = useRef<AbortController | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [bankLoaded, setBankLoaded] = useState(false);
  const [bank, setBank] = useState<BankContent[]>([]);
  const [query, setQuery] = useState(""),
    [minutes, setMinutes] = useState(60),
    [level, setLevel] = useState(""),
    [cursor, setCursor] = useState<string | null>(null);
  const visible = filterChecks(bank, query, minutes, level);
  const [history, setHistory] = useState<
    { id: string; title: string; state: string; startedAt: string; contentVersionId: string }[]
  >([]);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [content, setContent] = useState<BankContent | null>(null);
  const [writingTask, setWritingTask] = useState<CatalogItem | null>(null);
  const [writing, setWriting] = useState("");
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [assisted, setAssisted] = useState(false);
  const [outcome, setOutcome] = useState<BankOutcome | null>(null);
  const [writingOutcome, setWritingOutcome] = useState<string | null>(null);
  const [selected, setSelected] = useState(
    () => sessionRecovery.getItem(bankAttemptKey(subject)) || "",
  );
  const [error, setError] = useState("");
  const [message, setMessage] = useState("Loading available assessments…");
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    bankRequest.current = c;
    setLoadingMore(false);
    setBankLoaded(false);
    setBank([]);
    setCursor(null);
    Promise.all([
      api<{ items: BankContent[]; nextCursor?: string | null }>(
        `/content/items?type=DIAGNOSTIC&track=${encodeURIComponent(profile.examTrack)}`,
        { signal: c.signal },
      ),
      api<typeof history>("/practice/diagnostics", { signal: c.signal }),
    ])
      .then(([b, h]) => {
        if (!c.signal.aborted) {
          setBank(
            [...b.items].sort(
              (a, b) =>
                Number(h.some((v) => v.contentVersionId === a.versionId)) -
                Number(h.some((v) => v.contentVersionId === b.versionId)),
            ),
          );
          setHistory(h);
          setCursor(b.nextCursor ?? null);
          setBankLoaded(true);
          setMessage(
            b.items.length
              ? "Choose a diagnostic or resume saved work."
              : "No new diagnostic is available yet.",
          );
        }
      })
      .catch((e) => {
        if (!c.signal.aborted) setError(e.message);
      });
    return () => c.abort();
  }, [subject, profile.examTrack, refresh]);
  useEffect(() => {
    const c = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    let polls = 0;
    setError("");
    setOutcome(null);
    setWritingOutcome(null);
    setAttempt(null);
    setContent(null);
    setWritingTask(null);
    setDirty(false);
    setConflict(false);
    async function load() {
      if (!selected) return;
      const a = await getAttempt(selected, c.signal);
      if (c.signal.aborted) return;
      const b = a.content as unknown as BankContent;
      if (!["DIAGNOSTIC", "TRANSFER"].includes(b.type))
        throw new Error("Choose a diagnostic or transfer attempt.");
      setAttempt(a);
      setContent(b);
      const saved = decodeAnswers(a.text);
      setAnswers(saved.answers);
      setAssisted(saved.assisted);
      setWriting(saved.writing);
      setMessage(
        a.state === "DRAFT"
          ? "Saved diagnostic draft · unanswered items remain blank."
          : "Submission saved · checking assessment.",
      );
      if (b.writingTask) {
        const w = await catalogItem(b.writingTask.id, b.writingTask.versionId, c.signal);
        if (!c.signal.aborted) setWritingTask(w);
      }
      if (a.state === "SUBMITTED") await poll(a);
    }
    async function poll(a: Attempt) {
      try {
        const v = await bankOutcome(a.id, c.signal);
        if (c.signal.aborted) return;
        setOutcome(v);
        setMessage(
          v.status === "COMPLETED"
            ? "Objective assessment saved. Supported skills only; no overall IELTS estimate."
            : `Assessment ${v.status.toLowerCase()}. Your answers are saved.`,
        );
        const writingId = (a as Attempt & { writingAttemptId?: string | null }).writingAttemptId;
        if (writingId) {
          try {
            const w = await bankOutcome(writingId, c.signal);
            if (!c.signal.aborted) setWritingOutcome(w.status);
          } catch (e) {
            if (e instanceof ApiError && e.status === 404) setWritingOutcome("PENDING");
            else throw e;
          }
        } else setWritingOutcome("UNASSESSED / INSUFFICIENT_SAMPLE");
        if (
          (["QUEUED", "RUNNING"].includes(v.status) || v.projectionStatus === "PENDING") &&
          polls++ < 20
        )
          timer = setTimeout(() => poll(a).catch(showError), 2500);
      } catch (e) {
        if (e instanceof ApiError && e.status === 404 && polls++ < 20) {
          timer = setTimeout(() => poll(a).catch(showError), 2000);
        } else throw e;
      }
    }
    function showError(e: Error) {
      if (!c.signal.aborted) setError(e.message);
    }
    load().catch(showError);
    return () => {
      c.abort();
      clearTimeout(timer);
    };
  }, [selected, subject, refresh]);
  useEffect(() => {
    if (!dirty) return;
    const guard = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);
  async function start(item: BankContent) {
    if (dirty && !window.confirm("Discard unsaved answer changes and start a new attempt?")) return;
    setBusy(true);
    setError("");
    try {
      const token = crypto.randomUUID();
      const a = await independentAttempt(item.track, item.id, item.versionId, {
        session: commandKey(
          `bank_start:${encodeURIComponent(subject)}:${item.versionId}`,
          token + ":session",
        ),
        attempt: commandKey(`bank_attempt:${encodeURIComponent(subject)}:${item.versionId}`, token),
      });
      sessionRecovery.setItem(bankAttemptKey(subject), a.id);
      setSelected(a.id);
      setRefresh((n) => n + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Check saved attempts before retrying.");
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    if (!attempt || busy) return;
    setBusy(true);
    setError("");
    try {
      const saved = await saveAnswers(attempt, answers, assisted, writing);
      setAttempt(saved);
      setDirty(false);
      setMessage("Answers saved on server.");
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) setConflict(true);
      setError(
        e instanceof Error
          ? e.message
          : "Save outcome is unknown. Your local edits are still visible.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function submit() {
    if (!attempt || dirty || conflict) return;
    setBusy(true);
    setError("");
    try {
      await submitAttempt(
        attempt.id,
        commandKey(
          `bank_submit:${encodeURIComponent(subject)}:${attempt.id}`,
          String(attempt.revision),
        ),
        attempt.revision,
      );
      setRefresh((n) => n + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Check submission status before retrying.");
    } finally {
      setBusy(false);
    }
  }
  function reload() {
    if (dirty && !window.confirm("Discard visible unsaved edits and reload the server draft?"))
      return;
    setRefresh((n) => n + 1);
  }
  const noWork = !selected && !attempt && !history.length && !bank.length;
  const submitted = attempt?.state === "SUBMITTED";
  return (
    <AppShell coachContext="Diagnostic">
      <header className="flex flex-col gap-md">
        <h1 className="font-headline text-headline-lg">{tr("Diagnostic & Transfer")}</h1>
        <p>
          {tr(
            "Work without hints to record your starting point. Each skill shows how many answers you got right. Skipped questions are listed separately.",
          )}
        </p>
        {!noWork && <p role="status">{message}</p>}
        {!attempt && !selected && <CoverageCheck />}
        {dirty ? (
          <p role="status">{tr("Unsaved changes on this page. Save before leaving.")}</p>
        ) : null}
        {error ? <p role="alert">{error}</p> : null}
        {!noWork && (
          <div className="ui-actions">
            <button className="ui-button" onClick={reload}>
              <RefreshCw size={16} aria-hidden />
              {tr("Reload saved status")}
            </button>
            <button className="ui-button ui-ghost" onClick={() => navigate("today")}>
              {tr("Back to Learning Journey")}
            </button>
          </div>
        )}
      </header>
      {noWork ? (
        <section className="ui-surface ui-empty">
          <span className="ui-emblem">
            <ClipboardList size={20} aria-hidden />
          </span>
          {error ? (
            <h2>{tr("Could not load assessments")}</h2>
          ) : bankLoaded ? (
            <>
              <h2 role="status">{tr("No diagnostic available yet")}</h2>
              <p>
                {tr(
                  "Questions will appear here after independent review. You can practise writing in the meantime. No score has been assigned.",
                )}
              </p>
            </>
          ) : (
            <p role="status" className="brand-loading">
              {tr("Loading available assessments…")}
            </p>
          )}
          <div className="ui-actions">
            <ActionPillButton onClick={() => navigate("learning-hub")}>
              {tr("Explore writing practice")}
            </ActionPillButton>
            <button className="ui-button" disabled={!bankLoaded && !error} onClick={reload}>
              <RefreshCw size={16} aria-hidden />
              {tr("Reload saved status")}
            </button>
            <button className="ui-button ui-ghost" onClick={() => navigate("today")}>
              {tr("Back to Learning Journey")}
            </button>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl">
          <aside className="ui-surface lg:col-span-4 bg-surface border border-border rounded-lg p-xl flex flex-col gap-lg">
            <h2 className="font-title text-title-lg">{tr("Reviewed diagnostic bank")}</h2>
            {bank.length > 0 && (
              <>
                <label>
                  {tr("Topic or skill")}
                  <input
                    type="search"
                    className="ui-control w-full"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </label>
                <div className="flex flex-wrap gap-sm">
                  <label>
                    {tr("Time")}
                    <select
                      className="ui-control block"
                      value={minutes}
                      onChange={(e) => setMinutes(Number(e.target.value))}
                    >
                      {[5, 15, 30, 60].map((m) => (
                        <option key={m} value={m}>
                          {tr("Up to")} {m} {tr("min")}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {tr("Level")}
                    <select
                      className="ui-control block"
                      value={level}
                      onChange={(e) => setLevel(e.target.value)}
                    >
                      <option value="">{tr("All levels")}</option>
                      {Array.from(new Set(bank.map((b) => b.difficulty).filter(Boolean))).map(
                        (l) => (
                          <option key={l}>{l}</option>
                        ),
                      )}
                    </select>
                  </label>
                </div>
                <small role="status">
                  {visible.length} of {bank.length} {tr("loaded checks match")}
                </small>
              </>
            )}
            {visible.map((b) => (
              <div key={b.versionId}>
                <h3 className="font-semibold">{b.title}</h3>
                <p>{b.objective}</p>
                <p className="text-sm text-primary">
                  {history.some((h) => h.contentVersionId === b.versionId)
                    ? "Previously opened"
                    : "New"}{" "}
                  · {b.questions.length} {tr("questions")} {b.difficulty && " · " + b.difficulty}
                </p>
                <p>
                  {b.minutes} {tr("min · version")} {b.revision}
                </p>
                <button disabled={busy} className="ui-button text-primary" onClick={() => start(b)}>
                  {tr("Start new diagnostic")}
                </button>
              </div>
            ))}
            {cursor && (
              <button
                className="ui-button ui-ghost"
                disabled={busy || loadingMore}
                onClick={async () => {
                  const signal = bankRequest.current?.signal;
                  if (!signal || signal.aborted) return;
                  setLoadingMore(true);
                  setError("");
                  try {
                    const page = await api<{ items: BankContent[]; nextCursor: string | null }>(
                      "/content/items?" +
                        new URLSearchParams({
                          type: "DIAGNOSTIC",
                          track: profile.examTrack,
                          cursor,
                        }),
                      { signal },
                    );
                    if (signal.aborted) return;
                    setBank((old) =>
                      [...old, ...page.items].sort(
                        (a, b) =>
                          Number(history.some((h) => h.contentVersionId === a.versionId)) -
                          Number(history.some((h) => h.contentVersionId === b.versionId)),
                      ),
                    );
                    setCursor(page.nextCursor);
                  } catch (e) {
                    if (!signal.aborted)
                      setError(e instanceof Error ? e.message : "Could not load more checks.");
                  } finally {
                    if (!signal.aborted) setLoadingMore(false);
                  }
                }}
              >
                {tr("Load more checks")}
              </button>
            )}
            {!bank.length ? <p>{tr("Awaiting independently reviewed content.")}</p> : null}
            {history.length > 0 && (
              <label>
                {tr("Saved attempts")}
                <select
                  aria-label={tr("Diagnostic history")}
                  value={selected}
                  onChange={(e) => {
                    if (dirty && !window.confirm("Discard unsaved edits?")) return;
                    sessionRecovery.setItem(bankAttemptKey(subject), e.target.value);
                    setSelected(e.target.value);
                  }}
                  className="ui-control w-full bg-background border border-border rounded p-sm"
                >
                  <option value="">{tr("Choose saved work")}</option>
                  {history.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.title} · {displayLabel(h.state)} · {new Date(h.startedAt).toLocaleString()}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </aside>
          <section className="lg:col-span-8 flex flex-col gap-xl">
            {content && attempt ? (
              <>
                <article className="ui-surface bg-surface border border-border rounded-lg p-xl flex flex-col gap-xl">
                  <h2 className="font-headline text-headline-md">{content.title}</h2>
                  <p>{content.objective}</p>
                  {content.questions.map((q, index) => (
                    <fieldset
                      key={q.id}
                      disabled={submitted || busy || conflict}
                      className="flex flex-col gap-md"
                    >
                      <legend className="font-title text-title-md">
                        {index + 1}. {q.prompt}
                      </legend>
                      {q.choices.map((choice, i) => (
                        <label
                          key={i}
                          className={`border border-border rounded-md p-md flex gap-md ${answers[q.id] === i ? "bg-primary-container" : "bg-background"}`}
                        >
                          <input
                            type="radio"
                            name={`${attempt.id}:${q.id}`}
                            checked={answers[q.id] === i}
                            onChange={() => {
                              setAnswers((a) => ({ ...a, [q.id]: i }));
                              setDirty(true);
                            }}
                          />
                          {choice}
                        </label>
                      ))}
                    </fieldset>
                  ))}
                  {content.writingTask ? (
                    <div className="flex flex-col gap-md">
                      <h3 className="font-title text-title-lg">{tr("Writing sample")}</h3>
                      <p>
                        {writingTask?.prompt ||
                          "Writing prompt unavailable. Reload to verify current content before submitting a sample."}
                      </p>
                      <label>
                        {tr("Your writing")}
                        <textarea
                          aria-label={tr("Diagnostic writing sample")}
                          rows={10}
                          value={writing}
                          disabled={submitted || busy || conflict || !writingTask}
                          onChange={(e) => {
                            setWriting(e.target.value);
                            setDirty(true);
                          }}
                          className="ui-control w-full bg-background border border-border rounded p-md"
                        />
                      </label>
                      <p>
                        {tr(
                          "Blank or insufficient samples remain unassessed. Eligible samples are submitted for separate writing feedback.",
                        )}
                      </p>
                    </div>
                  ) : null}
                  <label className="flex gap-md">
                    <input
                      type="checkbox"
                      checked={assisted}
                      disabled={submitted || busy || conflict}
                      onChange={(e) => {
                        setAssisted(e.target.checked);
                        setDirty(true);
                      }}
                    />
                    {tr(
                      "I used outside help. Assisted results are excluded from independent baseline/mastery.",
                    )}
                  </label>
                  {!submitted ? (
                    <div className="flex flex-wrap gap-lg">
                      <ActionPillButton disabled={busy || !dirty || conflict} onClick={save}>
                        {tr("Save answers")}
                      </ActionPillButton>
                      <button
                        disabled={busy || dirty || conflict || attempt.revision === 0}
                        onClick={submit}
                        className="ui-button border border-border rounded px-lg py-md"
                      >
                        {tr("Submit saved answers")}
                      </button>
                    </div>
                  ) : (
                    <p>
                      {tr("Submitted answers are immutable. Start a new attempt for a retake.")}
                    </p>
                  )}
                </article>
                {outcome?.feedback ? (
                  <article className="ui-surface bg-surface border border-border rounded-lg p-xl flex flex-col gap-md">
                    <h2 className="font-title text-title-lg">
                      {tr("Supported sub-skill results")}
                    </h2>
                    <p>
                      <StatusBadge state={outcome.feedback.status} /> {tr("· projection")}{" "}
                      {displayLabel(outcome.projectionStatus)}
                    </p>
                    <p>
                      {tr(
                        "Based on this attempt only. Skipped questions are excluded from accuracy.",
                      )}
                    </p>
                    {skillResults(outcome.feedback).map(({ skill, answered, correct, skipped }) => (
                      <div key={skill} className="grid gap-sm">
                        <div className="flex flex-wrap justify-between gap-sm">
                          <strong>{skillLabel(skill)}</strong>
                          <span>
                            {!answered
                              ? "Try this skill"
                              : correct < answered
                                ? "Review mistakes"
                                : skipped
                                  ? "Finish this skill"
                                  : "All correct"}
                          </span>
                        </div>
                        {answered > 0 && (
                          <progress
                            className="w-full accent-primary"
                            aria-label={skillLabel(skill)}
                            value={correct}
                            max={answered}
                          />
                        )}
                        <p>
                          {answered ? correct + " of " + answered + " correct" : "No answers"} ·{" "}
                          {skipped} {tr("skipped")}
                        </p>
                      </div>
                    ))}
                    {outcome.status === "COMPLETED" &&
                      outcome.projectionStatus === "APPLIED" &&
                      outcome.feedback.status !== "PARTIAL" && (
                        <AssignedLessonLink key={attempt.id} attemptId={attempt.id} />
                      )}
                    <button className="ui-button self-start" onClick={() => navigate("today")}>
                      {tr("View my journey")}
                    </button>
                    {outcome.feedback.coverage.map((q) => (
                      <div key={q.questionId} className="border-b border-border py-sm">
                        <p>
                          {skillLabel(q.skillId)} ·{" "}
                          {q.answered
                            ? q.correct
                              ? "Correct"
                              : "Needs practice"
                            : "Unanswered · insufficient evidence"}
                        </p>
                        <p>
                          {
                            outcome.feedback?.findings.find((f) => f.questionId === q.questionId)
                              ?.explanation
                          }
                        </p>
                      </div>
                    ))}
                    {assisted ? <p>{tr("Assisted learning evidence only.")}</p> : null}
                    {content.writingTask && (
                      <p>
                        {tr("Writing:")} {displayLabel(writingOutcome || "PENDING")}.
                      </p>
                    )}
                    <button
                      className="ui-button text-primary text-left"
                      onClick={() => navigate("my-progress")}
                    >
                      {tr("View evidence in Skill Tree")}
                    </button>
                  </article>
                ) : null}
              </>
            ) : (
              <p>{tr("Choose an assessment to see the questions here.")}</p>
            )}
          </section>
        </div>
      )}
    </AppShell>
  );
}
