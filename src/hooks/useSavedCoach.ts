import { useEffect, useRef, useState } from "react";
import {
  commandKey,
  getThread,
  lastAttemptKey,
  listThreads,
  ownCoach,
  sendMessage,
  waitForJob,
  type Thread,
} from "../services/ai";
import { recoveryGet } from "../services/recoveryStorage";
import { appLocation } from "../services/routes";
import type { CoachMessage } from "../types/bandup";

export function useSavedCoach(subject: string, locationKey: string) {
  const [coachMessages, setMessages] = useState<Record<string, CoachMessage[]>>({});
  const [coachLoading, setLoading] = useState(false);
  const scope = useRef(new AbortController());
  const sending = useRef(false);
  const attemptId =
    appLocation(locationKey).attemptId ?? recoveryGet(lastAttemptKey(subject), "session");
  const show = (thread: Thread) =>
    setMessages({
      saved: thread.messages.map((message) => ({
        id: message.id,
        role: message.role === "USER" ? "user" : "assistant",
        text: message.text,
      })),
    });
  const showError = (message: string) =>
    setMessages((rows) => ({
      ...rows,
      saved: [...(rows.saved ?? []), { id: crypto.randomUUID(), role: "error", text: message }],
    }));
  useEffect(() => {
    const controller = new AbortController();
    scope.current = controller;
    setMessages({});
    setLoading(false);
    sending.current = false;
    if (attemptId)
      listThreads(attemptId, controller.signal)
        .then((rows) => {
          const thread = rows.find((row) => row.kind === "COACH");
          return thread ? getThread(thread.id, controller.signal) : null;
        })
        .then((thread) => {
          if (thread && !controller.signal.aborted) show(thread);
        })
        .catch((error) => {
          if (!controller.signal.aborted)
            showError(
              error instanceof Error
                ? error.message
                : "Saved coaching history could not be loaded. Reopen the owned task and retry the read.",
            );
        });
    return () => controller.abort();
  }, [subject, attemptId]);
  async function sendCoachQuestion(_context: string, question: string) {
    if (sending.current || !question.trim()) return false;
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
      accepted = true;
      const saved = await getThread(thread, signal);
      if (!signal.aborted) show(saved);
      const result = await waitForJob(job.id, signal);
      if (signal.aborted) return accepted;
      show(await getThread(thread, signal));
      if (result.state !== "COMPLETED")
        showError(
          `${result.errorCode ?? result.state}. Your message is saved; check quota, reviewed evidence or provider availability before retrying.`,
        );
    } catch (error) {
      if (!signal.aborted)
        showError(
          `${accepted ? "Your message is saved; its response could not be confirmed. " : ""}${error instanceof Error ? error.message : "Check the saved conversation before retrying."}`,
        );
    } finally {
      if (!signal.aborted) {
        setLoading(false);
        sending.current = false;
      }
    }
    return accepted;
  }
  return { coachMessages, coachLoading, sendCoachQuestion };
}
