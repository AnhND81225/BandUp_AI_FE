import { useEffect, useRef, useState } from "react";
import {
  commandKey,
  getThread,
  lastAttemptKey,
  listThreads,
  ownCoach,
  sendMessage,
  waitForJob,
  type AiJob,
  type Thread,
} from "../services/ai";
import { tr } from "../i18n";
import { recoveryGet } from "../services/recoveryStorage";
import { appLocation } from "../services/routes";
import type { CoachMessage } from "../types/bandup";

export function useSavedCoach(subject: string, locationKey: string) {
  const [coachMessages, setMessages] = useState<Record<string, CoachMessage[]>>({});
  const [coachLoading, setLoading] = useState(false);
  const [revision, refresh] = useState(0);
  const scope = useRef(new AbortController());
  const sending = useRef(false);
  const location = appLocation(locationKey);
  const blocked =
    location.invalidResource ||
    location.route === "diagnostic" ||
    (location.route === "exam-center" && !!location.attemptId);
  const writing = ["writing-task1", "writing-studio", "assessment"].includes(location.route);
  const attemptId = blocked
    ? null
    : ((writing ? location.attemptId : null) ?? recoveryGet(lastAttemptKey(subject), "session"));
  const show = (thread: Thread) =>
    setMessages({
      saved: thread.messages.map((message) => ({
        id: message.id,
        role: message.role === "USER" ? "user" : "assistant",
        text:
          message.groundingStatus === "UNAVAILABLE"
            ? tr(
                "We can’t verify the sources for this reply. Refresh the conversation to check again.",
              )
            : message.text,
        ...(message.role === "ASSISTANT" && message.groundingStatus === "GROUNDED"
          ? {
              groundingStatus: message.groundingStatus,
              citations: message.citations,
              providerMode: message.providerMode,
              learnerContextNotice: message.learnerContextNotice,
            }
          : {}),
      })),
    });
  const showError = (message: string) =>
    setMessages((rows) => ({
      ...rows,
      saved: [...(rows.saved ?? []), { id: crypto.randomUUID(), role: "error", text: message }],
    }));
  function hideUnverifiedReplies() {
    setMessages((rows) => ({
      saved: (rows.saved ?? []).filter((message) => message.role === "user"),
    }));
  }
  async function syncThread(id: string, signal: AbortSignal, submitted?: AiJob) {
    const thread = await getThread(id, signal);
    signal.throwIfAborted();
    show(thread);
    let job = submitted ?? thread.jobs[0];
    if (!job) return;
    if (["QUEUED", "RUNNING", "CANCEL_REQUESTED"].includes(job.state)) {
      job = await waitForJob(job.id, signal);
      const updated = await getThread(id, signal);
      signal.throwIfAborted();
      show(updated);
    }
    if (job.state !== "COMPLETED") {
      showError(
        "Your question was saved. " +
          (job.state === "REVIEW_NEEDED"
            ? "The reply needs review."
            : job.state === "CANCELLED"
              ? "The reply was cancelled."
              : "The coach could not respond.") +
          (job.errorCode ? " (" + job.errorCode + ")" : ""),
      );
    }
  }
  useEffect(() => {
    setMessages({});
  }, [subject, attemptId]);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    scope.current = controller;
    sending.current = !!attemptId;
    setLoading(!!attemptId);
    if (attemptId)
      listThreads(attemptId, signal)
        .then((rows) => {
          signal.throwIfAborted();
          const thread = rows.find((row) => row.kind === "COACH");
          if (thread) return syncThread(thread.id, signal);
          setMessages({});
        })
        .catch(() => {
          if (signal.aborted) return;
          // A failed read cannot reconfirm that previously cited sources are still available.
          hideUnverifiedReplies();
          showError(tr("Could not verify saved replies. Refresh the conversation to try again."));
        })
        .finally(() => {
          if (!signal.aborted) {
            sending.current = false;
            setLoading(false);
          }
        });
    return () => controller.abort();
  }, [subject, attemptId, revision]);
  async function sendCoachQuestion(_context: string, question: string, onSaved?: () => void) {
    if (sending.current || question.trim().length < 2 || question.length > 2500) return false;
    if (!attemptId) {
      showError(
        "Open a published writing task first. Coach needs your owned guided practice context.",
      );
      return false;
    }
    sending.current = true;
    setLoading(true);
    let accepted = false;
    const signal = scope.current.signal;
    try {
      const thread = await ownCoach(subject, attemptId, signal);
      const job = await sendMessage(
        thread,
        question.trim(),
        commandKey(`bandup_shell_coach:${encodeURIComponent(subject)}:${thread}`, question.trim()),
        signal,
      );
      signal.throwIfAborted();
      accepted = true;
      onSaved?.();
      await syncThread(thread, signal, job);
    } catch (error) {
      if (!signal.aborted) {
        if (accepted) hideUnverifiedReplies();
        showError(
          `${accepted ? "Your message is saved; its response could not be confirmed. " : ""}${error instanceof Error ? error.message : "Check the saved conversation before retrying."}`,
        );
      }
    } finally {
      if (!signal.aborted) {
        setLoading(false);
        sending.current = false;
      }
    }
    return accepted;
  }
  return {
    coachAttemptId: attemptId,
    refreshCoach: () => refresh((n) => n + 1),
    coachMessages,
    coachLoading,
    sendCoachQuestion,
  };
}
