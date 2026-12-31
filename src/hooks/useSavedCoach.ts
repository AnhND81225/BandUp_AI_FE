import { useEffect, useRef, useState } from "react";
import {
  commandKey,
  getThread,
  lastAttemptKey,
  listThreads,
  ownCoach,
  sendMessage,
  waitForJob,
  type CoachJob,
  type Thread,
} from "../services/ai";
import { tr } from "../i18n";
import { recoveryGet } from "../services/recoveryStorage";
import { appLocation } from "../services/routes";
import type { CoachMessage } from "../types/bandup";

function coachReviewMessage(code: string | null) {
  switch (code) {
    case "COACH_PROVIDER_TIMEOUT":
      return tr(
        "Your question was saved. The reply needs review. The provider timed out. Refresh the conversation instead of resending.",
      );
    case "COACH_PROVIDER_IO_UNKNOWN":
      return tr(
        "Your question was saved. The reply needs review. The provider connection was interrupted. Refresh the conversation instead of resending.",
      );
    case "AI_CALL_OUTCOME_UNKNOWN":
      return tr(
        "Your question was saved. The reply needs review. The provider outcome is unknown. Refresh the conversation instead of resending.",
      );
    case "COACH_LANGUAGE_MISMATCH":
      return tr(
        "Your question was saved. The reply needs review because its language did not match your request.",
      );
    case "COACH_AGREEMENT_UNVERIFIED":
      return tr(
        "Your question was saved. We could not verify how the reply explains subject-verb agreement. It needs review.",
      );
    case "COACH_AGREEMENT_INCONSISTENT":
      return tr(
        "Your question was saved. The reply needs review because it may give conflicting advice about subject-verb agreement.",
      );
    case "COACH_REFERENCE_MISMATCH":
      return tr(
        "Your question was saved. The reply needs review because it may refer to the wrong example or topic.",
      );
    case "COACH_EDIT_SCOPE_INVALID":
      return tr(
        "Your question was saved. The reply needs review because it changed more than you requested.",
      );
    case "COACH_CITATION_NULL":
      return tr("Your question was saved. The reply needs review because a citation was missing.");
    case "COACH_CITATION_SOURCE_MISSING":
      return tr(
        "Your question was saved. The reply needs review because a source reference was missing.",
      );
    case "COACH_EVIDENCE_ID_MISSING":
      return tr(
        "Your question was saved. The reply needs review because no evidence reference was provided.",
      );
    case "COACH_EVIDENCE_ID_UNKNOWN":
      return tr(
        "Your question was saved. The reply needs review because the evidence reference did not match a passage.",
      );
    case "COACH_REWRITE_FORMAT_INVALID":
      return tr(
        "Your question was saved. The reply needs review because the rewritten example did not follow the requested format.",
      );
    case "COACH_CITATION_SOURCE_UNKNOWN":
      return tr(
        "Your question was saved. The reply needs review because the source reference was invalid for this question.",
      );
    case "COACH_CITATION_CHUNK_UNKNOWN":
      return tr(
        "Your question was saved. The reply needs review because the cited passage was not retrieved.",
      );
    case "COACH_CITATION_VERSION_MISMATCH":
      return tr(
        "Your question was saved. The reply needs review because the source version did not match.",
      );
    case "COACH_CITATION_QUOTE_EMPTY":
      return tr("Your question was saved. The reply needs review because the quotation was empty.");
    case "COACH_CITATION_QUOTE_MISMATCH":
      return tr(
        "Your question was saved. The reply needs review because the quotation did not match the source exactly.",
      );
    case "COACH_CITATION_SOURCE_REJECTED":
      return tr(
        "Your question was saved. The reply needs review because the source could not be reverified.",
      );
    case "COACH_CITATIONS_MISSING":
    case "COACH_CITATIONS_EXCESS":
    case "RAG_CITATION_INVALID":
    case "COACH_REFUSAL_SCOPE_INVALID":
      return tr(
        "Your question was saved. The reply needs review because its sources could not be verified.",
      );
    default:
      return tr("Your question was saved. The reply needs review.");
  }
}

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
              responseLanguage: message.responseLanguage,
              responseKind: message.responseKind,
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
  async function syncThread(id: string, signal: AbortSignal, submitted?: CoachJob) {
    const thread = await getThread(id, signal);
    signal.throwIfAborted();
    show(thread);
    let job: Pick<CoachJob, "id" | "state" | "errorCode"> = submitted ?? thread.jobs[0];
    if (!job) return;
    if (["QUEUED", "RUNNING", "CANCEL_REQUESTED"].includes(job.state)) {
      job = await waitForJob(job.id, signal);
      const updated = await getThread(id, signal);
      signal.throwIfAborted();
      show(updated);
    }
    if (job.state !== "COMPLETED") {
      showError(
        job.state === "REVIEW_NEEDED"
          ? coachReviewMessage(job.errorCode)
          : job.state === "CANCELLED"
            ? tr("Your question was saved. The reply was cancelled.")
            : job.errorCode === "RAG_NO_CONTEXT"
              ? tr("Your question was saved. No verified source is available for this task.")
              : tr("Your question was saved. The coach could not respond."),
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
    } catch {
      if (!signal.aborted) {
        if (accepted) hideUnverifiedReplies();
        showError(
          accepted
            ? tr("Your message is saved. Refresh the conversation to check for a reply.")
            : tr("Check the saved conversation before retrying."),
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
