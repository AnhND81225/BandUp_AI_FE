import { sessionRecovery } from "../../services/recoveryStorage";
import { useEffect, useState } from "react";
import { useSessionSubject } from "../auth/AuthGate";
import { api } from "../../services/api";
import {
  commandKey,
  getThread,
  lastAttemptKey,
  listThreads,
  ownCoach,
  sendMessage,
  type AiJob,
  type Thread,
} from "../../services/ai";
export function OwnedConversation({ speaking = false }: { speaking?: boolean }) {
  const subject = useSessionSubject();
  const [thread, setThread] = useState<Thread | null>(null);
  const [session, setSession] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [job, setJob] = useState<AiJob | null>(null);
  const attemptId = sessionRecovery.getItem(lastAttemptKey(subject));
  useEffect(() => {
    setThread(null);
    setSession(null);
    setJob(null);
    setError("");
    const abort = new AbortController();
    async function restore() {
      if (!attemptId) return;
      if (speaking) {
        const sessions = await api<{ id: string; threadId: string; contextAttemptId: string }[]>(
          "/practice/speaking/sessions",
          { signal: abort.signal },
        );
        const saved = sessions.find((s) => s.contextAttemptId === attemptId);
        if (saved) {
          const value = await getThread(saved.threadId, abort.signal);
          if (!abort.signal.aborted) {
            setSession(saved.id);
            setThread(value);
            setJob(value.jobs[0] || null);
          }
        }
      } else {
        const saved = (await listThreads(attemptId, abort.signal)).find((t) => t.kind === "COACH");
        if (saved) {
          const value = await getThread(saved.id, abort.signal);
          if (!abort.signal.aborted) {
            setThread(value);
            setJob(value.jobs[0] || null);
          }
        }
      }
    }
    restore().catch((reason) => {
      if (!abort.signal.aborted) setError(reason.message);
    });
    return () => abort.abort();
  }, [subject, attemptId, speaking]);
  async function refresh() {
    if (!thread) return;
    try {
      const value = await getThread(thread.id);
      setThread(value);
      setJob(value.jobs[0] || null);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to read the saved conversation.");
    }
  }
  async function send() {
    if (!attemptId || !text.trim()) return;
    setBusy(true);
    setError("");
    try {
      let current = thread,
        id = session;
      if (!current) {
        if (speaking) {
          const saved = await api<{ id: string; threadId: string }>("/practice/speaking/sessions", {
            method: "POST",
            headers: {
              "Idempotency-Key": commandKey(
                `bandup_speaking_start:${encodeURIComponent(subject)}:${attemptId}`,
                attemptId,
              ),
            },
            body: JSON.stringify({ contextAttemptId: attemptId }),
          });
          id = saved.id;
          setSession(id);
          current = await getThread(saved.threadId);
        } else current = await getThread(await ownCoach(subject, attemptId));
        setThread(current);
      }
      const key = commandKey(
        `bandup_conversation_send:${encodeURIComponent(subject)}:${current.id}`,
        text,
      );
      const pending = speaking
        ? await api<AiJob>(`/practice/speaking/sessions/${id}/turns`, {
            method: "POST",
            headers: { "Idempotency-Key": key },
            body: JSON.stringify({ text }),
          })
        : await sendMessage(current.id, text, key);
      setJob(pending);
      setThread(await getThread(current.id));
      setText("");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "The send outcome is unknown. Refresh the saved conversation before retrying.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="ui-surface bg-surface border border-border rounded-lg p-xl flex flex-col gap-md">
      <h2 className="font-headline text-title-lg">
        {speaking ? "Speaking practice · text only" : "Saved AI Coach"}
      </h2>
      <p>
        {speaking
          ? "This is the text-only alternative around your selected task. It produces no recording, acoustic metrics or pronunciation score."
          : "Ask for a concept or targeted hint tied to your owned guided attempt. Replies use eligible reviewed knowledge."}
      </p>
      {!attemptId ? (
        <p role="status">
          Open a published task in Writing Studio first to establish your practice context.
        </p>
      ) : null}
      <ol className="flex flex-col gap-md" aria-label="Saved conversation">
        {thread?.messages.map((m) => (
          <li key={m.id} className="p-md bg-background rounded">
            <strong>{m.role === "USER" ? "You" : "Tutor"}</strong>
            <p className="whitespace-pre-wrap">{m.text}</p>
          </li>
        ))}
      </ol>
      {job ? (
        <p role="status">
          Reply {job.state.toLowerCase()}
          {job.errorCode
            ? ` · ${job.errorCode}. Your message is saved; check policy/content/service availability.`
            : ""}
        </p>
      ) : null}
      {error ? <p role="alert">{error}</p> : null}
      <label htmlFor={speaking ? "speaking-turn" : "coach-message"}>
        {speaking ? "Your typed turn" : "Your question"}
      </label>
      <textarea
        id={speaking ? "speaking-turn" : "coach-message"}
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={2500}
        className="ui-control border border-border rounded p-md bg-background"
      />
      <div className="flex gap-md">
        <button
          className="ui-button"
          onClick={send}
          disabled={
            busy ||
            !attemptId ||
            text.trim().length < 2 ||
            (!!job && ["QUEUED", "RUNNING", "CANCEL_REQUESTED"].includes(job.state))
          }
        >
          Send
        </button>
        <button className="ui-button" onClick={refresh} disabled={!thread || busy}>
          Refresh saved reply
        </button>
      </div>
    </section>
  );
}
