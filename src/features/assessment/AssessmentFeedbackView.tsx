import { StatusBadge, displayLabel } from "../../components/common/StatusBadge";
import { appLocation } from "../../services/routes";
import { localRecovery, sessionRecovery } from "../../services/recoveryStorage";
import { useEffect, useState } from "react";
import { useAppStore } from "../../store/useAppStore";
import { useSessionSubject } from "../auth/AuthGate";
import { ApiError, api } from "../../services/api";
import {
  assessmentHistory,
  byAttempt,
  getAssessment,
  evidenceSegments,
  retryAssessment,
  type Assessment,
  type Finding,
} from "../../services/assessment";
import { getAttempt, type Attempt } from "../../services/practice";
import { commandKey, lastAttemptKey, type AiJob } from "../../services/ai";

function assessmentIssue(code: string | null) {
  if (code === "AI_EVIDENCE_INVALID")
    return "We couldn’t verify the AI’s feedback against your submission, so we’ve withheld it.";
  if (code?.includes("QUOTA")) return "There isn’t enough AI quota to complete this assessment.";
  return "We couldn’t complete this assessment.";
}

export function AssessmentFeedbackView() {
  const subject = useSessionSubject();
  const { navigate, locationKey } = useAppStore();
  const linked = appLocation(locationKey);
  const [rows, setRows] = useState<Assessment[]>([]);
  const [value, setValue] = useState<Assessment | null>(null);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("Loading saved assessment…");
  const [retrying, setRetrying] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [selected, setSelected] = useState(() =>
    linked.attemptId
      ? `${linked.attemptId}${linked.evaluationId ? ":" + linked.evaluationId : ""}`
      : sessionRecovery.getItem(lastAttemptKey(subject)) || "",
  );
  useEffect(() => {
    const next = appLocation(locationKey);
    if (next.attemptId)
      setSelected(`${next.attemptId}${next.evaluationId ? ":" + next.evaluationId : ""}`);
  }, [locationKey]);
  useEffect(() => {
    const controller = new AbortController();
    assessmentHistory(controller.signal)
      .then((rows) => setRows(rows.filter((r) => r.rubricVersion !== "exact-choice-v1")))
      .catch((reason) => {
        if (!controller.signal.aborted) setError(reason.message);
      });
    return () => controller.abort();
  }, [refresh, subject]);
  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    let count = 0;
    setMessage("Loading saved assessment…");
    setValue(null);
    setAttempt(null);
    setError("");
    async function load() {
      if (linked.invalidResource) {
        setError("This saved assessment link is invalid. Choose owned work from history.");
        return;
      }
      if (!selected) {
        setMessage("Submit a published writing task to view persisted feedback.");
        return;
      }
      try {
        const [attemptId, evaluationId] = selected.split(":");
        const saved = await getAttempt(attemptId, controller.signal);
        if (controller.signal.aborted) return;
        setAttempt(saved);
        if (saved.state !== "SUBMITTED") {
          setMessage("This draft has not been submitted.");
          return;
        }
        const result = evaluationId
          ? await getAssessment(evaluationId, controller.signal)
          : await byAttempt(attemptId, controller.signal);
        if (controller.signal.aborted) return;
        if (result.attemptId !== saved.id || result.submittedRevision !== saved.revision)
          throw new Error(
            "This assessment refers to another attempt or submitted revision. Keep the server submission unchanged.",
          );
        setValue(result);
        setMessage(result.status === "COMPLETED" ? "Feedback saved" : "");
        if (["QUEUED", "RUNNING"].includes(result.status) && count < 25)
          timer = setTimeout(load, Math.min(8000, 1000 * 2 ** Math.min(count++, 3)));
      } catch (reason) {
        if (controller.signal.aborted) return;
        if (reason instanceof ApiError && reason.status === 404 && count < 15) {
          setMessage("Submission saved; waiting for the assessment job…");
          timer = setTimeout(load, Math.min(8000, 1000 * 2 ** Math.min(count++, 3)));
        } else
          setError(
            reason instanceof Error
              ? reason.message
              : "Unable to load the saved assessment. Retry the read.",
          );
      }
    }
    void load();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [selected, refresh, subject, locationKey]);
  const needsAttention = value && ["FAILED", "REVIEW_NEEDED", "CANCELLED"].includes(value.status);
  const newer =
    value &&
    rows.find(
      (row) =>
        row.attemptId === value.attemptId &&
        row.scorerVersion === value.scorerVersion &&
        row.rubricVersion === value.rubricVersion &&
        row.revision > value.revision,
    );
  async function retry() {
    if (!value || retrying || !needsAttention || newer || value.revision >= 3) return;
    setRetrying(true);
    try {
      setError("");
      const next = await retryAssessment(
        value,
        commandKey(
          `bandup_assessment_retry:${encodeURIComponent(subject)}:${value.id}`,
          String(value.jobVersion),
        ),
        "Learner requested retry after reviewing the saved failure",
      );
      if (window.location.hash !== locationKey) return;
      navigate("assessment", { attempt: value.attemptId, evaluation: next.id });
      setRefresh((n) => n + 1);
    } catch {
      if (window.location.hash === locationKey)
        setError("We couldn’t confirm the retry. Refresh saved status before trying again.");
    } finally {
      setRetrying(false);
    }
  }
  const feedback =
    value?.status === "COMPLETED" && value.rubricVersion !== "exact-choice-v1"
      ? value.feedback
      : null;
  return (
    <div className="min-h-screen text-on-surface">
      <header className="ui-workflow-bar sticky top-0 bg-surface border-b border-border p-lg flex flex-wrap items-center justify-between gap-md">
        <button
          className="ui-button"
          onClick={() =>
            navigate(
              attempt?.content.type === "WRITING_TASK_1" ? "writing-task1" : "writing-studio",
              attempt ? { attempt: attempt.id } : {},
            )
          }
        >
          Back to Writing Studio
        </button>
        <h1 className="font-headline text-title-lg">Assessment &amp; Feedback</h1>
        <button className="ui-button" onClick={() => setRefresh((n) => n + 1)}>
          Refresh saved status
        </button>
      </header>
      <main className="ui-workspace max-w-6xl mx-auto p-lg md:p-2xl flex flex-col gap-xl">
        <label>
          Assessment history
          <select
            aria-label="Assessment history"
            value={selected}
            onChange={(e) => {
              setSelected(e.target.value);
              sessionRecovery.setItem(lastAttemptKey(subject), e.target.value.split(":")[0]);
              const [attempt, evaluation] = e.target.value.split(":");
              if (attempt)
                navigate("assessment", { attempt, ...(evaluation ? { evaluation } : {}) });
            }}
            className="ui-control border border-border bg-surface p-sm rounded w-full"
          >
            <option value="">Choose submitted work</option>
            {rows.map((row) => (
              <option key={row.id} value={`${row.attemptId}:${row.id}`}>
                {new Date(row.createdAt).toLocaleString()} · {displayLabel(row.status)} · revision{" "}
                {row.revision}
              </option>
            ))}
          </select>
        </label>
        {message ? (
          <p role="status">{message}</p>
        ) : value && !needsAttention ? (
          <p role="status">
            <StatusBadge state={value.status} />
          </p>
        ) : null}
        {value?.rubricVersion === "exact-choice-v1" ? (
          <p>
            Objective results are available in Diagnostic &amp; Transfer.{" "}
            <button className="ui-button" onClick={() => navigate("diagnostic")}>
              Open diagnostic
            </button>
          </p>
        ) : null}
        {value?.status === "COMPLETED" ? (
          <p role="status">
            Learning profile: {displayLabel(value.projectionStatus || "PENDING")}. Assisted
            correction does not establish mastery.
          </p>
        ) : null}
        {error ? <p role="alert">{error}</p> : null}
        {value?.status === "COMPLETED" &&
        value.feedbackAvailability &&
        value.feedbackAvailability !== "AVAILABLE" ? (
          <p role="alert">
            The evaluation is saved, but its sources need review or could not be verified. Feedback
            is temporarily withheld; your submission remains intact.
          </p>
        ) : null}
        {value && needsAttention ? (
          <section
            className="ui-surface p-lg flex flex-col gap-md"
            aria-labelledby="assessment-issue"
          >
            <div className="ui-actions" role="status">
              <h2 id="assessment-issue">Assessment</h2>
              <StatusBadge state={value.status} />
            </div>
            <p>{assessmentIssue(value.errorCode)} Your submitted work is saved.</p>
            {newer ? (
              <button
                className="ui-button"
                onClick={() =>
                  navigate("assessment", { attempt: value.attemptId, evaluation: newer.id })
                }
              >
                Open newer assessment
              </button>
            ) : value.revision >= 3 ? (
              <p>This submission has reached the assessment retry limit.</p>
            ) : (
              <button className="ui-button" disabled={retrying} onClick={retry}>
                {retrying ? "Requesting retry…" : "Request assessment retry"}
              </button>
            )}
          </section>
        ) : null}
        {feedback && attempt && value ? (
          <>
            <section className="ui-surface bg-surface border border-border rounded-lg p-xl flex flex-col gap-lg">
              <h2 className="font-headline text-headline-md">
                {feedback.scoreEstimate === null
                  ? "Feedback available · Band estimates are not available yet"
                  : `Estimated practice band ${feedback.scoreEstimate} (non-official)`}
              </h2>
              {feedback.providerMode === "SIMULATED" ? (
                <p role="note">Deterministic test feedback · no real AI evaluation.</p>
              ) : null}
              <p>{feedback.summary}</p>
              <p>{feedback.uncertainty}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-md">
                {feedback.criteria.map((c) => (
                  <article
                    key={c.criterion}
                    className="ui-panel border border-border rounded-md p-md"
                  >
                    <h3>{displayLabel(c.criterion)}</h3>
                    <p>{c.score === null ? "No calibrated score" : c.score}</p>
                    <p>{c.why}</p>
                    <p>{c.how}</p>
                  </article>
                ))}
              </div>
            </section>
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-xl">
              <article className="ui-surface lg:col-span-7 bg-surface border border-border rounded-lg p-xl">
                <h2 className="font-title text-title-lg">Submitted evidence</h2>
                <p className="whitespace-pre-wrap leading-relaxed">
                  {evidenceSegments(attempt.text, feedback.findings).map((part, i) =>
                    part.findingId ? (
                      <mark
                        key={i}
                        className="bg-warning-container text-on-surface"
                        title="Verified submitted-text span"
                      >
                        {part.text}
                      </mark>
                    ) : (
                      <span key={i}>{part.text}</span>
                    ),
                  )}
                </p>
              </article>
              <aside className="lg:col-span-5 flex flex-col gap-lg">
                {feedback.findings.map((f) => (
                  <FindingCard
                    key={`${value.id}:${f.id}`}
                    finding={f}
                    assessment={value}
                    attempt={attempt}
                  />
                ))}
                <p>{feedback.nextAction}</p>
              </aside>
            </section>
            <section className="ui-surface bg-surface border border-border rounded-lg p-xl">
              <h2>Sources</h2>
              {feedback.citations.map((c) => (
                <article key={c.chunkId} className="py-md">
                  <h3>
                    {c.url ? (
                      <a
                        href={c.url}
                        target="_blank"
                        rel="noreferrer"
                        className="ui-button text-primary"
                      >
                        {c.label}
                      </a>
                    ) : (
                      c.label
                    )}
                  </h3>
                  <blockquote>{c.quote}</blockquote>
                  <p>{c.attribution}</p>
                </article>
              ))}
            </section>
          </>
        ) : null}
      </main>
    </div>
  );
}
function FindingCard({
  finding,
  assessment,
  attempt,
}: {
  finding: Finding;
  assessment: Assessment;
  attempt: Attempt;
}) {
  const subject = useSessionSubject();
  const [revision, setRevision] = useState("");
  const [error, setError] = useState("");
  const [check, setCheck] = useState<{ id: string; state: string; job?: AiJob } | null>(null);
  const [busy, setBusy] = useState(false);
  const buffer = `bandup_correction_buffer:${encodeURIComponent(subject)}:${assessment.id}:${finding.id}`;
  useEffect(() => {
    const abort = new AbortController();
    const local = localRecovery.getItem(buffer);
    if (local !== null) setRevision(local);
    api<{ id: string; findingId: string; assessmentId: string; revision: string; state: string }[]>(
      `/practice/sessions/${attempt.sessionId}/steps`,
      { signal: abort.signal },
    )
      .then(async (rows) => {
        const saved = rows.find(
          (s) => s.findingId === finding.id && s.assessmentId === assessment.id,
        );
        if (saved && !abort.signal.aborted) {
          if (local === null) setRevision(saved.revision);
          const result = await api<{ id: string; state: string; job: AiJob }>(
            `/practice/step-checks/${saved.id}`,
            { signal: abort.signal },
          );
          if (!abort.signal.aborted) setCheck(result);
        }
      })
      .catch((reason) => {
        if (!abort.signal.aborted) setError(reason.message);
      });
    return () => abort.abort();
  }, [assessment.id, finding.id]);
  async function submit() {
    setBusy(true);
    setError("");
    try {
      const body = {
        attemptId: attempt.id,
        assessmentId: assessment.id,
        findingId: finding.id,
        revision,
      };
      const key = commandKey(
        `bandup_revision:${encodeURIComponent(subject)}:${assessment.id}:${finding.id}`,
        JSON.stringify(body),
      );
      setCheck(
        await api(`/practice/sessions/${attempt.sessionId}/steps/${finding.id}/check`, {
          method: "POST",
          headers: { "Idempotency-Key": key },
          body: JSON.stringify(body),
        }),
      );
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Check saved correction status before retrying.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function refresh() {
    if (!check) return;
    try {
      setCheck(await api(`/practice/step-checks/${check.id}`));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to read correction status.");
    }
  }
  return (
    <section className="ui-surface bg-surface border border-border rounded-lg p-lg flex flex-col gap-md">
      <h3>{displayLabel(finding.category)}</h3>
      <blockquote>{finding.quote}</blockquote>
      <p>{finding.explanation}</p>
      <details>
        <summary>Hint 1</summary>
        {finding.hint1}
      </details>
      <details>
        <summary>Hint 2</summary>
        {finding.hint2}
      </details>
      <label htmlFor={`revision-${finding.id}`}>Your correction</label>
      <textarea
        id={`revision-${finding.id}`}
        maxLength={10000}
        value={revision}
        onChange={(e) => {
          setRevision(e.target.value);
          try {
            localRecovery.setItem(buffer, e.target.value);
          } catch {
            setError(
              "Device backup unavailable. Keep a copy until the server accepts your correction.",
            );
          }
        }}
        className="ui-control border border-border rounded bg-background p-md"
      />
      <button className="ui-button" disabled={busy || !revision.trim()} onClick={submit}>
        Check my correction
      </button>
      {check ? (
        <>
          <p role="status">
            Correction <StatusBadge state={check.state} /> · assisted practice
          </p>
          <button className="ui-button" onClick={refresh}>
            Check correction status
          </button>
          {check.job?.result ? (
            <p>
              {check.job.result.passed
                ? "Correction accepted for this finding. Independent transfer is still required."
                : "Try again using the feedback."}{" "}
              {check.job.result.reply}
            </p>
          ) : null}
          {check.job?.errorCode ? (
            <p role="alert">We couldn’t verify this correction. Your changes are saved.</p>
          ) : null}
        </>
      ) : null}
      {error ? <p role="alert">{error}</p> : null}
    </section>
  );
}
