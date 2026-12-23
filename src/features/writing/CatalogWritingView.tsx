import { StudyLoading } from "../../components/common/StudyLoading";
import { WritingModes } from "./WritingModes";
import { PracticeTimer } from "./PracticeTimer";
import { StudioHeading } from "../../components/layout/StudioHeading";
import { AppShell } from "../../components/layout/AppShell";
import { StudyMascotCorner } from "../../components/common/StudyMascotCorner";
import { tr } from "../../i18n";
import { AddWord } from "../knowledge/LanguageTools";
import { Outline } from "./Outline";
import { ActionPillButton } from "../../components/common/ActionPillButton";
import { appLocation, routeHash } from "../../services/routes";
import { localRecovery, sessionRecovery } from "../../services/recoveryStorage";
import { lastAttemptKey } from "../../services/ai";
import { useEffect, useRef, useState } from "react";
import { catalogItem, type CatalogItem } from "../../services/content";
import { ApiError } from "../../services/api";
import {
  getAttempt,
  startKeys,
  submissionIntent,
  listAttempts,
  startAttempt,
  startSession,
  saveDraft,
  submitAttempt,
  type Attempt,
} from "../../services/practice";
import { useSessionSubject } from "../auth/AuthGate";
import { useAppStore } from "../../store/useAppStore";

export function CatalogWritingView() {
  const subject = useSessionSubject();
  const { navigate, route, locationKey } = useAppStore();
  const [linkedAttempt, setLinkedAttempt] = useState<Attempt | null>(null);
  const [item, setItem] = useState<CatalogItem | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setItem(null);
    setError("");
    setLinkedAttempt(null);
    const linked = appLocation(locationKey);
    async function load() {
      if (linked.invalidResource)
        throw new Error("This saved-work link is invalid. Choose an owned task from Learning Hub.");
      if (linked.attemptId) {
        const saved = await getAttempt(linked.attemptId, controller.signal);
        if ((route === "writing-task1") !== (saved.content.type === "WRITING_TASK_1"))
          throw new Error("Open the matching task type from your saved work.");
        if (!controller.signal.aborted) {
          setLinkedAttempt(saved);
          setItem(saved.content);
        }
        return;
      }
      const ref =
        linked.contentId && linked.versionId
          ? { id: linked.contentId, versionId: linked.versionId }
          : JSON.parse(
              sessionRecovery.getItem(`bandup_content_selection:${encodeURIComponent(subject)}`) ||
                "null",
            );
      if (!ref || typeof ref.id !== "string" || typeof ref.versionId !== "string")
        throw new Error("Choose a published task in Learning Hub before opening the studio.");
      const value = await catalogItem(ref.id, ref.versionId, controller.signal);
      if ((route === "writing-task1") !== (value.type === "WRITING_TASK_1"))
        throw new Error("Choose a matching task type in Learning Hub.");
      if (!controller.signal.aborted) setItem(value);
    }
    load().catch((reason) => {
      if (!controller.signal.aborted)
        setError(
          reason instanceof Error
            ? reason.message
            : "This task is unavailable. Check saved state in Learning Hub.",
        );
    });
    return () => controller.abort();
  }, [subject, route, locationKey, retry]);
  if (!item && !error) return <StudyLoading>Loading published task…</StudyLoading>;
  if (!item)
    return (
      <AppShell coachContext="Writing Studio" coachEnabled={false}>
        <section className="ui-surface p-8 flex flex-col items-start gap-4">
          <h1 className="font-headline text-title-md">{tr("Writing Studio")}</h1>
          <p role="alert">{error}</p>
          <button
            className="ui-button"
            type="button"
            onClick={() => navigate("learning-hub", { skill: "writing" })}
          >
            {tr("Choose a task")}
          </button>
          {error ? (
            <button className="ui-button" type="button" onClick={() => setRetry((n) => n + 1)}>
              {tr("Retry task")}
            </button>
          ) : null}
        </section>
      </AppShell>
    );
  return (
    <PracticeEditor
      key={`${item.versionId}:${linkedAttempt?.id ?? "catalog"}`}
      item={item}
      initialAttempt={linkedAttempt}
    />
  );
}
interface Buffer {
  text: string;
  revision: number;
}
function PracticeEditor({
  item,
  initialAttempt,
}: {
  item: CatalogItem;
  initialAttempt: Attempt | null;
}) {
  const subject = useSessionSubject();
  const { navigate, route, vietnamese: vi } = useAppStore();
  const root = `bandup_practice_v1:${encodeURIComponent(subject)}:${item.versionId}`;
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [versions, setVersions] = useState<Attempt[]>([]);
  const [text, setText] = useState("");
  const [status, setStatus] = useState("Loading saved attempt…");
  const [retainedText, setRetainedText] = useState<string | null>(null);
  const [explainFeedback, setExplainFeedback] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [conflictReady, setConflictReady] = useState(false);
  const [problem, setProblem] = useState("");
  const [conflict, setConflict] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const remote = useRef<Attempt | null>(null);
  const editor = useRef("");
  const saving = useRef<Promise<void> | null>(null);
  const mounted = useRef(true);
  function bufferKey(id: string) {
    return `${root}:buffer:${id}`;
  }
  function keepBuffer(id: string, value: string, revision: number) {
    return localRecovery.setItem(bufferKey(id), JSON.stringify({ text: value, revision }));
  }
  function adopt(next: Attempt, retainLocal = false) {
    remote.current = next;
    setAttempt(next);
    sessionRecovery.setItem(lastAttemptKey(subject), next.id);
    if (!retainLocal) {
      editor.current = next.text;
      setText(next.text);
    }
  }
  useEffect(() => {
    const controller = new AbortController();
    mounted.current = true;
    async function load() {
      setProblem("");
      setConflict(false);
      setStatus("Loading saved attempt…");
      const list = initialAttempt ? [] : await listAttempts(item.versionId, controller.signal);
      let saved: Attempt;
      const assigned = sessionRecovery.getItem(
        `bandup_assigned_attempt:${encodeURIComponent(subject)}`,
      );
      if (initialAttempt)
        saved =
          reload === 0 ? initialAttempt : await getAttempt(initialAttempt.id, controller.signal);
      else if (assigned && list.some((a) => a.id === assigned))
        saved = await getAttempt(assigned, controller.signal);
      else if (list.length)
        saved = await getAttempt(
          (list.find((row) => row.state === "DRAFT") || list[0]).id,
          controller.signal,
        );
      else {
        const keys = startKeys(`${root}:start`);
        const session = await startSession(keys.session, item.track, controller.signal);
        saved = await startAttempt(
          keys.attempt,
          { sessionId: session.id, contentId: item.id, contentVersionId: item.versionId },
          controller.signal,
        );
      }
      if (controller.signal.aborted) return;
      adopt(saved);
      let buffer: Buffer | null = null;
      try {
        buffer = JSON.parse(localRecovery.getItem(bufferKey(saved.id)) || "null");
      } catch {
        /* server state remains authoritative */
      }
      if (buffer && typeof buffer.text === "string" && buffer.text !== saved.text) {
        if (saved.state === "DRAFT") {
          editor.current = buffer.text;
          setText(buffer.text);
          if (buffer.revision !== saved.revision) {
            setConflict(true);
            setStatus("Conflict: local text retained");
            setProblem(
              "A newer server draft exists. Compare it before choosing which text to save.",
            );
          } else setStatus("Unsaved local changes restored");
        } else {
          setRetainedText(buffer.text);
          setProblem(
            "An unsynced local buffer was retained on this device. The submitted response is read-only.",
          );
          setStatus("Submitted · waiting for assessment");
        }
      } else
        setStatus(
          saved.state === "SUBMITTED" ? "Submitted · waiting for assessment" : "Saved on server",
        );
    }
    load().catch((reason) => {
      if (!controller.signal.aborted) {
        setProblem(
          reason.message ||
            "Unable to load practice. Retry a read before creating another attempt.",
        );
        setStatus("Practice unavailable");
      }
    });
    return () => {
      controller.abort();
      mounted.current = false;
    };
  }, [item.versionId, reload]);
  async function flush() {
    if (saving.current) await saving.current;
    const current = remote.current;
    if (!current || current.state !== "DRAFT" || editor.current === current.text) return;
    const value = editor.current;
    setBusy(true);
    setStatus("Saving to server…");
    const task = (async () => {
      try {
        const next = await saveDraft(current.id, value, current.revision);
        if (!mounted.current) return;
        if (current.text.trim())
          setVersions((old) =>
            [
              current,
              ...old.filter((v) => v.id === current.id && v.revision !== current.revision),
            ].slice(0, 5),
          );
        adopt(next, true);
        if (editor.current !== next.text) {
          keepBuffer(next.id, editor.current, next.revision);
          setStatus("Unsaved changes");
        } else {
          try {
            localRecovery.removeItem(bufferKey(next.id));
          } catch {
            /* server receipt is sufficient */
          }
          setStatus("Saved on server");
          setProblem("");
        }
      } catch (reason) {
        if (mounted.current) {
          setStatus("Not saved on server");
          setProblem(
            reason instanceof Error
              ? reason.message
              : "Save outcome could not be confirmed. Check server state before retrying.",
          );
          if (reason instanceof ApiError && reason.status === 409) {
            setConflict(true);
            setConflictReady(false);
            try {
              const latest = await getAttempt(current.id);
              if (mounted.current) {
                if (latest.state === "SUBMITTED") {
                  setRetainedText(editor.current);
                  setConflict(false);
                }
                adopt(latest, latest.state === "DRAFT");
                setConflictReady(true);
              }
            } catch {
              if (mounted.current)
                setProblem(
                  "A newer server state exists, but could not be loaded. Keep your text and check saved status before resolving.",
                );
            }
          }
        }
        throw reason;
      } finally {
        if (mounted.current) setBusy(false);
      }
    })();
    saving.current = task;
    try {
      await task;
    } finally {
      if (saving.current === task) saving.current = null;
    }
  }
  useEffect(() => {
    if (!attempt || attempt.state !== "DRAFT" || conflict || problem || text === attempt.text)
      return;
    const timer = window.setTimeout(() => {
      void flush().catch(() => {});
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [text, attempt?.revision, conflict, problem]);
  function edit(value: string) {
    if (!attempt || attempt.state !== "DRAFT") return;
    editor.current = value;
    setText(value);
    const stored = keepBuffer(attempt.id, value, remote.current?.revision || 0);
    setStatus(
      stored
        ? "Unsaved changes · local backup kept"
        : "Unsaved changes · device backup unavailable",
    );
  }
  async function checkServer() {
    if (!attempt) return;
    setBusy(true);
    try {
      const next = await getAttempt(attempt.id);
      if (!mounted.current) return;
      const local = editor.current;
      if (next.state === "SUBMITTED" && local !== next.text) setRetainedText(local);
      setConflictReady(true);
      adopt(next, next.state === "DRAFT" && local !== next.text);
      if (next.state === "SUBMITTED") {
        setConflict(false);
        setProblem("");
        setStatus("Submitted · waiting for assessment");
      } else if (local !== next.text) {
        setConflict(true);
        setProblem(
          "Local and server text differ. Neither will overwrite the other without your choice.",
        );
        setStatus("Conflict: local text retained");
      } else {
        setConflict(false);
        setProblem("");
        setStatus("Saved on server");
      }
    } catch (reason) {
      setProblem(reason instanceof Error ? reason.message : "Unable to check the saved state.");
    } finally {
      if (mounted.current) setBusy(false);
    }
  }
  function chooseServer() {
    if (!remote.current || !conflictReady) return;
    try {
      localRecovery.removeItem(bufferKey(remote.current.id));
    } catch {}
    adopt(remote.current);
    setConflict(false);
    setProblem("");
    setStatus("Saved on server");
  }
  function chooseLocal() {
    if (!remote.current || !conflictReady) return;
    keepBuffer(remote.current.id, editor.current, remote.current.revision);
    setConflict(false);
    setProblem("");
    setStatus("Unsaved changes");
    setAttempt({ ...remote.current });
  }
  async function submit() {
    if (!remote.current || conflict) return;
    setSubmitting(true);
    try {
      await flush();
      const current = remote.current;
      if (!current || current.text !== editor.current) return;
      setBusy(true);
      setProblem("");
      const intent = submissionIntent(`${root}:submit:${current.id}`, current.revision);
      const result = await submitAttempt(current.id, intent.key, intent.revision);
      if (!mounted.current) return;
      adopt({
        ...current,
        state: result.state,
        revision: result.revision,
        assessmentStatus: result.assessmentStatus,
        publicationStatus: "PENDING",
      });
      setStatus("Submitted · waiting for assessment");
    } catch (reason) {
      if (mounted.current) {
        setProblem(
          reason instanceof Error
            ? reason.message
            : "Submission could not be confirmed. Check status before retrying.",
        );
        setStatus("Submission not confirmed");
      }
    } finally {
      if (mounted.current) {
        setBusy(false);
        setSubmitting(false);
      }
    }
  }
  async function reattempt() {
    if (!attempt || attempt.state !== "SUBMITTED") return;
    setBusy(true);
    setProblem("");
    try {
      const keyName = `${root}:reattempt:${attempt.id}`;
      const keys = startKeys(keyName);
      const session = await startSession(keys.session, item.track);
      const next = await startAttempt(keys.attempt, {
        sessionId: session.id,
        contentId: item.id,
        contentVersionId: item.versionId,
        previousAttemptId: attempt.id,
      });
      if (mounted.current) {
        adopt(next);
        setConflict(false);
        setStatus("Saved on server");
        navigate(route, { attempt: next.id });
      }
    } catch (reason) {
      setProblem(
        reason instanceof Error
          ? reason.message
          : "Unable to confirm reattempt creation. Reload saved attempts before retrying.",
      );
    } finally {
      if (mounted.current) setBusy(false);
    }
  }
  if (!attempt && !problem && status === "Loading saved attempt…")
    return <StudyLoading>{tr(status)}</StudyLoading>;
  if (!attempt)
    return (
      <AppShell coachContext="Writing Studio" coachEnabled={false}>
        <section className="ui-surface flex flex-col items-start gap-4 p-8">
          <h1 className="font-headline text-title-md">{tr("Writing Studio")}</h1>
          <p role="status">{tr(status)}</p>
          {problem ? <p role="alert">{problem}</p> : null}
          <button className="ui-button" type="button" onClick={() => setReload((n) => n + 1)}>
            {tr("Reload saved attempt")}
          </button>
          <button
            className="ui-button"
            type="button"
            onClick={() => navigate("learning-hub", { skill: "writing" })}
          >
            {tr("Back to catalog")}
          </button>
        </section>
      </AppShell>
    );
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const minimum = attempt.content.minWords;
  return (
    <AppShell coachContext="Writing Studio" coachEnabled={attempt.mode === "GUIDED"}>
      <header className="writing-bar">
        <StudioHeading title={tr("Writing Studio")} subtitle={attempt.content.title} />
        <div className="writing-tools">
          {attempt.state === "DRAFT" && (
            <PracticeTimer key={attempt.id} minutes={attempt.content.minutes} vi={vi} />
          )}
          <WritingModes
            disabled={submitting}
            onSwitch={() =>
              attempt.state === "SUBMITTED"
                ? navigate("assessment", { attempt: attempt.id })
                : setExplainFeedback((v) => !v)
            }
          />
        </div>
      </header>
      {explainFeedback && attempt.state === "DRAFT" && (
        <p role="status" className="writing-tip">
          {vi
            ? "Hãy lưu và nộp bài để nhận phản hồi. Bản nháp của bạn vẫn ở đây."
            : "Submit your response to get feedback. You can keep editing your draft here."}
        </p>
      )}
      <div className="ui-editor-grid writing-grid grid grid-cols-1 lg:grid-cols-12 min-w-0">
        <aside className="ui-editor-pane lg:col-span-5 p-lg bg-surface border-r border-border flex flex-col gap-md">
          <h2>{vi ? "Đề bài" : "Prompt"}</h2>
          <p className="whitespace-pre-wrap">{attempt.content.prompt}</p>
          <p>
            {vi ? "Tối thiểu" : "Min"} {attempt.content.minWords} {vi ? "từ" : "words"}
          </p>
          {attempt.mode === "GUIDED" && attempt.state === "DRAFT" && !submitting && !conflict && (
            <Outline
              key={attempt.id}
              attempt={{ ...attempt, text }}
              insert={(block) => edit([text, block].filter(Boolean).join("\n\n"))}
            />
          )}
        </aside>
        <section className="ui-editor-pane lg:col-span-7 p-lg flex flex-col gap-lg min-w-0">
          <label className="sr-only" htmlFor="essay-editor">
            {tr("Your draft")}
          </label>
          <textarea
            id="essay-editor"
            maxLength={100000}
            readOnly={attempt.state === "SUBMITTED" || submitting}
            value={text}
            onChange={(e) => edit(e.target.value)}
            placeholder={vi ? "Bắt đầu viết bài…" : "Start writing your essay…"}
            className="writing-paper"
          />
          <p role="status" className="text-sm text-[#52627c]">
            {tr(status)}
          </p>
          {problem ? <p role="alert">{problem}</p> : null}
          {retainedText ? (
            <details>
              <summary>{tr("Unsynced device buffer (not submitted)")}</summary>
              <pre className="whitespace-pre-wrap break-words">{retainedText}</pre>
              <p>
                {tr(
                  "You can copy this text into a linked reattempt. The submitted response stays unchanged.",
                )}
              </p>
            </details>
          ) : null}
          {conflict ? (
            <section className="ui-panel border border-border p-md">
              <h2>{tr("Server draft for comparison")}</h2>
              <pre className="whitespace-pre-wrap break-words">{remote.current?.text}</pre>
              <button
                className="ui-button"
                type="button"
                disabled={!conflictReady}
                onClick={chooseServer}
              >
                {tr("Use server version")}
              </button>
              <button
                className="ui-button"
                type="button"
                disabled={!conflictReady}
                onClick={chooseLocal}
              >
                {tr("Keep my text and save against latest revision")}
              </button>
            </section>
          ) : null}
          <div className="writing-footer">
            <span className="writing-count">
              {words} {vi ? "từ" : words === 1 ? "word" : "words"}
              {minimum > 0 && attempt.state === "DRAFT" && (
                <>
                  <progress
                    aria-label={vi ? "Tiến độ số từ" : "Word count progress"}
                    max={minimum}
                    value={Math.min(words, minimum)}
                  />
                  <small>
                    {words < minimum
                      ? vi
                        ? `Còn ${minimum - words} từ`
                        : `${minimum - words} more to reach ${minimum}`
                      : vi
                        ? "Đã đủ số từ"
                        : "Minimum reached"}
                  </small>
                </>
              )}
            </span>
            {attempt.state === "DRAFT" ? (
              <>
                <button
                  className="ui-button"
                  type="button"
                  disabled={busy || conflict}
                  onClick={() => {
                    void flush().catch(() => {});
                  }}
                >
                  {tr("Save draft")}
                </button>
                <ActionPillButton
                  type="button"
                  disabled={busy || conflict || !!problem || !text.trim()}
                  onClick={submit}
                >
                  {tr("Submit response")}
                </ActionPillButton>
              </>
            ) : (
              <>
                <button className="ui-button" type="button" disabled={busy} onClick={reattempt}>
                  {tr("Start linked reattempt")}
                </button>
                <ActionPillButton
                  disabled={busy}
                  onClick={() => navigate("assessment", { attempt: attempt.id })}
                >
                  {vi ? "Xem nhận xét" : "Inspect feedback"}
                </ActionPillButton>
              </>
            )}
          </div>
        </section>
        <details className="lg:col-span-12 text-sm">
          <summary className="cursor-pointer py-2">
            {vi ? "Công cụ và lịch sử" : "Tools and history"}
          </summary>
          <div className="grid gap-3 justify-items-start">
            <p>
              {tr("Content revision")} {attempt.contentVersion}
            </p>
            <p className="text-sm text-[#52627c]">
              {attempt.mode === "GUIDED" ? "Guided" : "Independent"} {tr("practice · Started")}{" "}
              {new Date(attempt.startedAt).toLocaleTimeString()}
            </p>
            <button className="ui-button" type="button" disabled={busy} onClick={checkServer}>
              {tr("Check saved status")}
            </button>
            {versions.some((v) => v.id === attempt.id) && (
              <details>
                <summary>{tr("Earlier drafts in this session")}</summary>
                {versions
                  .filter((v) => v.id === attempt.id)
                  .map((v) => (
                    <details key={v.revision}>
                      <summary>
                        {tr("Revision")} {v.revision}
                      </summary>
                      <p className="whitespace-pre-wrap break-words">{v.text}</p>
                    </details>
                  ))}
              </details>
            )}
            <details className="text-body-sm ui-muted">
              <summary>{tr("Attempt details")}</summary>
              <a className="ui-button" href={routeHash(route, { attempt: attempt.id })}>
                {tr("Direct link to saved work")}
              </a>
              <p className="break-all">
                {tr("Attempt:")} {attempt.id}
              </p>
            </details>
            {(attempt.mode === "GUIDED" || attempt.state === "SUBMITTED") && (
              <AddWord skill="Writing" />
            )}
          </div>
        </details>
        {attempt.state === "SUBMITTED" && attempt.publicationStatus === "FAILED" ? (
          <p className="lg:col-span-12" role="alert">
            {tr(
              "Your submitted response is saved, but delivery needs operator support. Keep this attempt reference; do not submit a duplicate.",
            )}
          </p>
        ) : null}
        <div className="studio-companion">
          <StudyMascotCorner emotion="focused" />
        </div>
      </div>
    </AppShell>
  );
}
