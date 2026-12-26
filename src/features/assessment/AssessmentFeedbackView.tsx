import { AppShell } from "../../components/layout/AppShell";
import { StudyLoading } from "../../components/common/StudyLoading";
import { RevisionTools } from "./RevisionTools";
import { WritingModes } from "../writing/WritingModes";
import { tr } from "../../i18n";
import "./assessment.css";
import { ArrowLeft, ArrowRight, RefreshCw, BookOpen, Lightbulb, Target } from "lucide-react";
import { ActionPillButton } from "../../components/common/ActionPillButton";
import { StatusBadge, displayLabel } from "../../components/common/StatusBadge";
import { appLocation } from "../../services/routes";
import { localRecovery, sessionRecovery } from "../../services/recoveryStorage";
import { useEffect, useRef, useState } from "react";
import { useAppStore } from "../../store/useAppStore";
import { useSessionSubject } from "../auth/AuthGate";
import { ApiError, api } from "../../services/api";
import {
  assessmentHistory,
  byAttempt,
  getAssessment,
  evidenceSegments,
  previewableFindings,
  retryAssessment,
  type Assessment,
  type Finding,
  type Feedback,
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
  const { navigate, locationKey, vietnamese: vi } = useAppStore();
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
    value?.status === "COMPLETED" &&
    value.rubricVersion !== "exact-choice-v1" &&
    (!value.feedbackAvailability || value.feedbackAvailability === "AVAILABLE")
      ? value.feedback
      : null;
  const openDraft = () =>
    attempt
      ? navigate(attempt.content.type === "WRITING_TASK_1" ? "writing-task1" : "writing-studio", {
          attempt: attempt.id,
        })
      : navigate("learning-hub", { skill: "writing" });
  const waiting =
    !error &&
    (value?.status === "QUEUED" ||
      value?.status === "RUNNING" ||
      (!value && !!selected && (!attempt || attempt.state === "SUBMITTED")));
  return (
    <AppShell coachContext="Writing Studio" coachEnabled={false}>
      <header className="writing-bar">
        <div className="studio-heading">
          <button
            type="button"
            className="studio-back"
            aria-label={tr("Back to Writing Studio")}
            onClick={openDraft}
          >
            <ArrowLeft size={17} aria-hidden />
          </button>
          <div>
            <p>{attempt?.content.title || tr("Writing Studio")}</p>
            <h1 aria-label={tr("Assessment & Feedback")}>{tr("Writing Studio")}</h1>
          </div>
        </div>
        <div className="writing-tools">
          <button
            className="studio-back"
            aria-label={tr("Refresh saved status")}
            title={tr("Refresh saved status")}
            onClick={() => setRefresh((n) => n + 1)}
          >
            <RefreshCw size={16} aria-hidden />
          </button>
          <WritingModes feedback onSwitch={openDraft} />
        </div>
      </header>
      <div className="assessment-page flex flex-col">
        {waiting && (
          <StudyLoading inline>
            {message || (vi ? "Đang xử lý bài viết…" : "Preparing your feedback…")}
          </StudyLoading>
        )}
        {!error && !waiting && !value && message && (
          <section className="ui-surface flex flex-col items-center gap-5 p-8 text-center">
            <img src="/study/skill_writing_cutout.png" alt="" className="w-40" />
            <h2 role="status">{tr(message)}</h2>
            <ActionPillButton onClick={openDraft}>
              {attempt ? tr("Back to Writing Studio") : tr("Choose a writing task")}
            </ActionPillButton>
          </section>
        )}
        {value?.rubricVersion === "exact-choice-v1" ? (
          <p>
            {tr("Objective results are available in Diagnostic & Transfer.")}{" "}
            <button className="ui-button" onClick={() => navigate("diagnostic")}>
              {tr("Open diagnostic")}
            </button>
          </p>
        ) : null}
        {error ? <p role="alert">{error}</p> : null}
        {value?.status === "COMPLETED" &&
        value.feedbackAvailability &&
        value.feedbackAvailability !== "AVAILABLE" ? (
          <p role="alert">
            {tr(
              "The evaluation is saved, but its sources need review or could not be verified. Feedback is temporarily withheld; your submission remains intact.",
            )}
          </p>
        ) : null}
        {value && needsAttention ? (
          <section
            className="ui-surface p-lg flex flex-col gap-md"
            aria-labelledby="assessment-issue"
          >
            <div className="ui-actions" role="status">
              <h2 id="assessment-issue">{tr("Assessment")}</h2>
              <StatusBadge state={value.status} />
            </div>
            <p>
              {assessmentIssue(value.errorCode)} {tr("Your submitted work is saved.")}
            </p>
            {newer ? (
              <button
                className="ui-button"
                onClick={() =>
                  navigate("assessment", { attempt: value.attemptId, evaluation: newer.id })
                }
              >
                {tr("Open newer assessment")}
              </button>
            ) : value.revision >= 3 ? (
              <p>{tr("This submission has reached the assessment retry limit.")}</p>
            ) : (
              <button className="ui-button" disabled={retrying} onClick={retry}>
                {retrying ? "Requesting retry…" : "Request assessment retry"}
              </button>
            )}
          </section>
        ) : null}
        {feedback && attempt && value && (
          <WritingReview key={value.id} feedback={feedback} attempt={attempt} assessment={value} />
        )}
        <div className="assessment-history">
          <label>
            {tr("Assessment history")}
            <select
              aria-label={tr("Assessment history")}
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
              <option value="">{tr("Choose submitted work")}</option>
              {rows.map((row) => (
                <option key={row.id} value={`${row.attemptId}:${row.id}`}>
                  {new Date(row.createdAt).toLocaleString()} · {displayLabel(row.status)}{" "}
                  {tr("· revision")} {row.revision}
                </option>
              ))}
            </select>
          </label>
          {value?.status === "COMPLETED" ? (
            <div className="ui-actions" role="status">
              <StatusBadge state="COMPLETED" label="Feedback saved" />
              <span>
                {tr("Learning profile ·")} {displayLabel(value.projectionStatus || "PENDING")}
              </span>
            </div>
          ) : value && !needsAttention ? (
            <p role="status">
              <StatusBadge state={value.status} />
            </p>
          ) : null}
        </div>
      </div>
    </AppShell>
  );
}

function criterionName(name: string) {
  if (name === "COHERENCE_COHESION") return "Coherence and cohesion";
  if (name === "GRAMMATICAL_RANGE_ACCURACY") return "Grammatical range and accuracy";
  return displayLabel(name);
}

type SavedCorrection = { id: string; findingId: string; assessmentId: string; revision: string };

function WritingReview({
  feedback,
  attempt,
  assessment,
}: {
  feedback: Feedback;
  attempt: Attempt;
  assessment: Assessment;
}) {
  const { vietnamese: vi } = useAppStore();
  const [criterion, setCriterion] = useState(0);
  const [selected, setSelected] = useState(0);
  const panel = useRef<HTMLElement>(null);
  const highlighted = useRef<HTMLButtonElement>(null);
  const criteria = feedback.criteria;
  const current = criteria[criterion];
  const findings = [...feedback.findings].sort((a, b) => a.start - b.start);
  const active = findings[selected];
  const [applied, setApplied] = useState<string[]>([]);
  const [original, setOriginal] = useState(false);
  const eligible = previewableFindings(attempt.text, findings);
  const canPreview = eligible.includes(active);
  const fixed = active && applied.includes(active.id);
  const [practice, setPractice] = useState(false);
  const [steps, setSteps] = useState<SavedCorrection[]>([]);
  const [loadError, setLoadError] = useState("");
  useEffect(() => {
    if (!feedback.findings.length) return;
    const controller = new AbortController();
    api<SavedCorrection[]>(`/practice/sessions/${attempt.sessionId}/steps`, {
      signal: controller.signal,
    })
      .then((rows) => {
        if (!controller.signal.aborted)
          setSteps(rows.filter((row) => row.assessmentId === assessment.id));
      })
      .catch((reason) => {
        if (!controller.signal.aborted) setLoadError(reason.message);
      });
    return () => controller.abort();
  }, [assessment.id, attempt.sessionId, feedback.findings.length]);

  function openComment(index: number) {
    setSelected(index);
    requestAnimationFrame(() => {
      if (!panel.current) return;
      panel.current.scrollTop = 0;
      panel.current.focus({ preventScroll: true });
      panel.current.scrollIntoView({ block: "start" });
      if (getComputedStyle(panel.current).position === "sticky") {
        highlighted.current?.scrollIntoView({ block: "nearest" });
      }
    });
  }
  // When spans overlap, give the selected passage priority without duplicating essay text.
  const segments = evidenceSegments(
    attempt.text,
    findings.filter((f) => f === active || f.end <= active.start || f.start >= active.end),
  );
  const replacements = new Map(
    eligible.filter((f) => applied.includes(f.id)).map((f) => [f.id, f.suggestion!]),
  );
  const revised = segments.map(
    (part) => (part.findingId && replacements.get(part.findingId)) || part.text,
  );
  function toggleFix() {
    setOriginal(false);
    setApplied((ids) => (fixed ? ids.filter((id) => id !== active.id) : [...ids, active.id]));
    if (!fixed) {
      const pending = eligible.filter((f) => f !== active && !applied.includes(f.id));
      const next = pending.find((f) => f.start > active.start) ?? pending[0];
      if (next) openComment(findings.indexOf(next));
    }
  }
  const hasMark = active && segments.some((part) => part.findingId === active.id);
  function reveal(target: HTMLElement | null) {
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "nearest" });
  }
  return (
    <>
      <section className={active ? "review-workbench" : "review-workbench essay-only"}>
        <article className="ui-surface review-essay">
          <header className="review-switch">
            <h2>{vi ? "Bài viết đã đánh dấu" : "Annotated essay"}</h2>
            <span className="text-sm text-[#52627c]">
              {eligible.length ? (
                <span aria-live="polite">
                  {applied.length}/{eligible.length} {vi ? "đã sửa" : "applied"}
                </span>
              ) : (
                <>
                  {findings.length}{" "}
                  {vi ? "nhận xét" : findings.length === 1 ? "comment" : "comments"}
                </>
              )}
            </span>
          </header>
          {applied.length > 0 && (
            <RevisionTools
              vi={vi}
              original={original}
              onSelect={setOriginal}
              text={revised.join("")}
            />
          )}
          <p>
            {segments.map((part, i) => {
              const index = findings.findIndex((f) => f.id === part.findingId);
              return index < 0 ? (
                <span key={i}>{part.text}</span>
              ) : (
                <button
                  key={i}
                  className="essay-highlight"
                  data-fixed={!original && replacements.has(findings[index].id)}
                  ref={index === selected ? highlighted : null}
                  aria-pressed={index === selected}
                  aria-controls="writing-comment"
                  onClick={() => openComment(index)}
                >
                  {original ? part.text : revised[i]}
                </button>
              );
            })}
          </p>
        </article>
        {active && (
          <aside
            ref={panel}
            id="writing-comment"
            tabIndex={-1}
            className="review-comment"
            aria-label={tr("Passage feedback")}
          >
            <div className="ui-surface review-suggestion">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <span className="review-category">{displayLabel(active.category)}</span>
                <span className="text-[13px] text-[#52627c]">
                  {criterionName(active.criterion)}
                </span>
              </div>
              <p className="text-[14.5px] leading-[1.55]">{active.explanation}</p>
              <div className="review-example">
                <small>{vi ? "Bản gốc" : "Original"}</small>
                <div className={canPreview ? "line-through" : ""}>{active.quote}</div>
              </div>
              {canPreview && (
                <>
                  <div className="review-example suggested">
                    <small>{vi ? "Đề xuất" : "Suggested"}</small>
                    <div>{active.suggestion}</div>
                  </div>
                  <ActionPillButton onClick={toggleFix}>
                    {fixed ? (vi ? "Hoàn tác" : "Undo") : vi ? "Áp dụng" : "Apply fix"}
                  </ActionPillButton>
                  <small>
                    {vi
                      ? "Chỉ xem trước. Bài đã nộp không thay đổi."
                      : "Preview only. Your submission stays unchanged."}
                  </small>
                  <button
                    type="button"
                    className="text-sm text-[#3858b7] cursor-pointer"
                    aria-expanded={practice}
                    onClick={() => setPractice(!practice)}
                  >
                    {vi ? "Tự sửa và kiểm tra" : "Practise your own correction"}
                  </button>
                </>
              )}
              <div hidden={canPreview && !practice}>
                <div className="review-switch">
                  <h2 aria-live="polite">
                    {tr("Comment")} {selected + 1} of {findings.length}
                  </h2>
                  <div>
                    <button
                      aria-label={tr("Previous comment")}
                      disabled={selected === 0}
                      onClick={() => setSelected(selected - 1)}
                    >
                      <ArrowLeft size={18} />
                    </button>
                    <button
                      aria-label={tr("Next comment")}
                      disabled={selected === findings.length - 1}
                      onClick={() => setSelected(selected + 1)}
                    >
                      <ArrowRight size={18} />
                    </button>
                  </div>
                </div>
                {hasMark && (
                  <button
                    className="ui-button ui-ghost"
                    onClick={() => reveal(highlighted.current)}
                  >
                    {tr("Show in essay")}
                  </button>
                )}
                {loadError && <p role="alert">{loadError}</p>}
                {findings.map((finding, index) => (
                  <div key={finding.id} hidden={selected !== index}>
                    <FindingCard
                      saved={steps.find((row) => row.findingId === finding.id)}
                      finding={finding}
                      assessment={assessment}
                      attempt={attempt}
                    />
                  </div>
                ))}
              </div>
            </div>
            {findings.length > 1 && (
              <div
                className="review-list"
                role="group"
                aria-label={vi ? "Các nhận xét" : "Essay comments"}
              >
                {findings.map((finding, index) => (
                  <button
                    key={finding.id}
                    type="button"
                    aria-pressed={index === selected}
                    data-fixed={replacements.has(finding.id)}
                    onClick={() => openComment(index)}
                  >
                    <span>
                      {displayLabel(finding.category)} {applied.includes(finding.id) ? "✓" : ""}
                    </span>
                    <small>{criterionName(finding.criterion)}</small>
                  </button>
                ))}
              </div>
            )}
          </aside>
        )}
      </section>
      <section className="ui-surface review-overview">
        <div>
          <h2>{tr("Writing feedback")}</h2>
          {feedback.providerMode === "SIMULATED" && (
            <p role="note">{tr("Deterministic test feedback · no real AI evaluation.")}</p>
          )}
          <p>{feedback.summary}</p>
          <details className="review-disclosure">
            <summary>
              {feedback.scoreEstimate === null
                ? "Band estimate unavailable"
                : `Estimated practice band ${feedback.scoreEstimate} (non-official)`}
            </summary>
            <p>{feedback.uncertainty}</p>
          </details>
        </div>
        <div className="review-next">
          <h3>
            <Target size={19} aria-hidden />
            {tr("Next step")}
          </h3>
          <p>{feedback.nextAction}</p>
          {active && (
            <ActionPillButton onClick={() => openComment(selected)}>
              {tr("Review comments (")}
              {findings.length})
            </ActionPillButton>
          )}
        </div>
      </section>
      {current && (
        <section className="ui-surface review-criteria">
          <div role="group" aria-label={tr("Writing criteria")} className="criterion-options">
            {criteria.map((c, index) => (
              <button
                key={c.criterion}
                type="button"
                aria-pressed={criterion === index}
                onClick={() => setCriterion(index)}
              >
                {criterionName(c.criterion)}
                {c.score !== null && <strong> · {c.score}</strong>}
              </button>
            ))}
          </div>
          <div className="criterion-feedback" aria-live="polite">
            <div>
              <h3>
                <BookOpen size={17} aria-hidden />
                {tr("Assessment")}
              </h3>
              <p>{current.why}</p>
              {findings.map(
                (finding, index) =>
                  finding.criterion === current.criterion && (
                    <button
                      className="review-jump"
                      key={finding.id}
                      onClick={() => openComment(index)}
                    >
                      {tr("Comment")} {index + 1} · {displayLabel(finding.category)}{" "}
                      <ArrowRight size={15} aria-hidden />
                    </button>
                  ),
              )}
            </div>
            <div>
              <h3>
                <Lightbulb size={17} aria-hidden />
                {tr("How to improve")}
              </h3>
              <p>{current.how}</p>
            </div>
          </div>
        </section>
      )}
      {feedback.citations.length > 0 && (
        <details className="ui-surface review-sources review-disclosure">
          <summary>
            {tr("Sources (")}
            {feedback.citations.length})
          </summary>
          {feedback.citations.map((c, i) => (
            <article key={i}>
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
              {c.attribution && c.attribution !== c.label && <p>{c.attribution}</p>}
            </article>
          ))}
        </details>
      )}
    </>
  );
}

type CorrectionCheck = { id: string; state: string; revision: string; job?: AiJob };

async function readCorrection(
  expected: Pick<CorrectionCheck, "id" | "revision">,
  signal?: AbortSignal,
) {
  const result = await api<CorrectionCheck>(`/practice/step-checks/${expected.id}`, { signal });
  // Older servers only expose the submitted text through session history.
  if (
    result.id !== expected.id ||
    (result.revision !== undefined && result.revision !== expected.revision)
  ) {
    throw new Error("This result does not match the submitted correction.");
  }
  return { ...result, revision: expected.revision };
}

function FindingCard({
  saved,
  finding,
  assessment,
  attempt,
}: {
  saved?: SavedCorrection;
  finding: Finding;
  assessment: Assessment;
  attempt: Attempt;
}) {
  const subject = useSessionSubject();

  const [error, setError] = useState("");
  const [lastCheck, setCheck] = useState<CorrectionCheck | null>(null);
  const [busy, setBusy] = useState(false);
  const buffer = `bandup_correction_buffer:${encodeURIComponent(subject)}:${assessment.id}:${finding.id}`;
  const [draft, setRevision] = useState(() => localRecovery.getItem(buffer));
  const revision = draft ?? saved?.revision ?? "";
  const check = lastCheck?.revision === revision ? lastCheck : null;
  useEffect(() => {
    if (!saved) return;
    const abort = new AbortController();
    readCorrection(saved, abort.signal)
      .then((result) => {
        if (!abort.signal.aborted) setCheck((previous) => previous ?? result);
      })
      .catch((reason) => {
        if (!abort.signal.aborted) setError(reason.message);
      });
    return () => abort.abort();
  }, [saved]);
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
      const queued = await api<{ id: string; state: string }>(
        `/practice/sessions/${attempt.sessionId}/steps/${finding.id}/check`,
        {
          method: "POST",
          headers: { "Idempotency-Key": key },
          body: JSON.stringify(body),
        },
      );
      setCheck({ id: queued.id, state: queued.state, revision: body.revision });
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
      setError("");
      const result = await readCorrection(check);
      setCheck((current) => (current?.id === result.id ? result : current));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to read correction status.");
    }
  }
  return (
    <section className="review-finding">
      <details className="review-disclosure">
        <summary>{tr("Hint 1")}</summary>
        {finding.hint1}
      </details>
      <details className="review-disclosure">
        <summary>{tr("Hint 2")}</summary>
        {finding.hint2}
      </details>
      <label htmlFor={`revision-${finding.id}`}>{tr("Your correction")}</label>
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
      <ActionPillButton loading={busy} disabled={!revision.trim()} onClick={submit}>
        {tr("Check my correction")}
      </ActionPillButton>
      <small>{tr("Assisted corrections don’t count toward mastery.")}</small>
      {lastCheck && !check && (
        <p role="status">{tr("Draft changed. Check this version to see its result.")}</p>
      )}
      {check ? (
        <>
          <p role="status">
            {tr("Correction")} <StatusBadge state={check.state} /> {tr("· assisted practice")}
          </p>
          <button className="ui-button" onClick={refresh}>
            {tr("Check correction status")}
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
            <p role="alert">{tr("We couldn’t verify this correction. Your changes are saved.")}</p>
          ) : null}
        </>
      ) : null}
      {error ? <p role="alert">{error}</p> : null}
    </section>
  );
}
