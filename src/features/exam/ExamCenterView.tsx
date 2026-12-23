import { tr } from "../../i18n";
import { CoverageCheck } from "../dashboard/StudyFocus";
import { appLocation } from "../../services/routes";
import { ExamCatalog } from "./ExamCatalog";
import { TimedExam } from "./TimedExam";
import { ClipboardList, FileCheck2, LockKeyhole, PenLine, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { ActionPillButton } from "../../components/common/ActionPillButton";
import { displayLabel, StatusBadge } from "../../components/common/StatusBadge";
import { AppShell } from "../../components/layout/AppShell";
import { bankAttemptKey } from "../../services/adaptive";
import { lastAttemptKey } from "../../services/ai";
import { assessmentHistory, type Assessment } from "../../services/assessment";
import { recentAttempts, type AttemptSummary } from "../../services/practice";
import { sessionRecovery } from "../../services/recoveryStorage";
import { useAppStore } from "../../store/useAppStore";
import { useSessionSubject } from "../auth/AuthGate";

const listening = (row: Assessment) => row.scorerVersion === "listening-exact-choice-v1";
const reading = (row: Assessment) => row.scorerVersion === "reading-exact-choice-v1";
const objective = (row: Assessment) => row.rubricVersion === "exact-choice-v1";

// Diagnostic & Transfer reads the latest outcome by attempt. Writing supports exact revisions.
function historyRows(rows: Assessment[]) {
  const latest = new Map<string, Assessment>();
  for (const row of rows) {
    if (!objective(row)) continue;
    const previous = latest.get(row.attemptId);
    if (!previous || previous.revision < row.revision) latest.set(row.attemptId, row);
  }
  return rows.filter((row) => !objective(row) || latest.get(row.attemptId) === row);
}

export function ExamCenterView() {
  const subject = useSessionSubject();
  const { locationKey } = useAppStore();
  const location = appLocation(locationKey);
  if (location.attemptId && !location.invalidResource)
    return <TimedExam key={subject + location.attemptId} id={location.attemptId} />;
  return <ExamCenter key={subject} subject={subject} />;
}

function ExamCenter({ subject }: { subject: string }) {
  const { navigate } = useAppStore();
  const [rows, setRows] = useState<Assessment[]>([]);
  const [attempts, setAttempts] = useState<Map<string, AttemptSummary>>(new Map());
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const [kind, setKind] = useState("All");
  const [status, setStatus] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    setError("");
    recentAttempts(signal)
      .then((items) => {
        if (!signal.aborted) setAttempts(new Map(items.map((item) => [item.id, item])));
      })
      .catch(() => {
        // Titles are optional. The assessment list remains usable if Practice is unavailable.
        if (!signal.aborted) setAttempts(new Map());
      });
    assessmentHistory(signal)
      .then((items) => {
        if (!signal.aborted) setRows(historyRows(items));
      })
      .catch((reason) => {
        if (!signal.aborted) setError(reason.message);
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [refresh]);

  function open(row: Assessment) {
    if (listening(row)) navigate("listening-studio", { attempt: row.attemptId });
    else if (reading(row)) navigate("reading-studio", { attempt: row.attemptId });
    else if (objective(row)) {
      sessionRecovery.setItem(bankAttemptKey(subject), row.attemptId);
      navigate("diagnostic");
    } else {
      sessionRecovery.setItem(lastAttemptKey(subject), row.attemptId);
      navigate("assessment", { attempt: row.attemptId, evaluation: row.id });
    }
  }
  const filtered = rows.filter(
    (row) =>
      (kind === "All" ||
        (listening(row)
          ? "Listening"
          : reading(row)
            ? "Reading"
            : objective(row)
              ? "Diagnostic & Transfer"
              : "Writing") === kind) &&
      (!status || row.status === status),
  );
  const statuses = new Set(rows.map((row) => row.status));

  return (
    <AppShell
      coachContext="Exam Center"
      coachInsightTitle={tr("Assessment history")}
      coachInsightBody={tr(
        "Open a saved writing task to review feedback and practise corrections.",
      )}
    >
      <div className="@container grid gap-lg min-w-0">
        <ExamCatalog />
        <details className="rounded-[24px] bg-white p-5 ring-1 ring-[#0b1d3a]/6">
          <summary className="cursor-pointer font-medium">{tr("Practice options")}</summary>
          <div className="mt-4 grid gap-4">
            <CoverageCheck />
            <section className="grid @xl:grid-cols-2 gap-md" aria-label={tr("Practice options")}>
              <article className="ui-surface p-lg @xl:p-xl flex flex-col gap-md items-start">
                <PenLine aria-hidden className="text-primary" />
                <h2 className="font-title text-title-lg">{tr("Writing practice")}</h2>
                <ActionPillButton className="mt-auto" onClick={() => navigate("learning-hub")}>
                  {tr("Choose a task")}
                </ActionPillButton>
              </article>
              <article className="ui-surface p-lg @xl:p-xl flex flex-col gap-md items-start">
                <ClipboardList aria-hidden className="text-primary" />
                <h2 className="font-title text-title-lg">{tr("Diagnostic & Transfer")}</h2>
                <ActionPillButton
                  className="mt-auto"
                  tone="secondary"
                  onClick={() => navigate("diagnostic")}
                >
                  {tr("Open diagnostic")}
                </ActionPillButton>
              </article>
            </section>
          </div>
        </details>
        <details className="rounded-[24px] bg-white p-5 ring-1 ring-[#0b1d3a]/6">
          <summary className="cursor-pointer font-medium">{tr("Assessment history")}</summary>
          <section className="ui-surface p-md @xl:p-xl" aria-label={tr("Recent assessments")}>
            <div className="ui-section-head">
              <h2>{tr("Recent assessments")}</h2>
              <button
                className="ui-button ui-ghost"
                disabled={loading}
                onClick={() => setRefresh((n) => n + 1)}
              >
                <RefreshCw size={16} aria-hidden /> {tr("Refresh history")}
              </button>
            </div>
            {loading && (
              <p role="status" className="brand-loading">
                {tr("Loading history…")}
              </p>
            )}
            {error && (
              <p role="alert">
                {error} {rows.length > 0 && "Showing the last loaded history."}
              </p>
            )}
            {!loading && !error && !rows.length && (
              <div className="ui-empty">
                <span className="ui-emblem">
                  <FileCheck2 size={20} aria-hidden />
                </span>
                <h3 className="text-title-md">{tr("No assessments yet")}</h3>
                <p>{tr("Submit a writing task or diagnostic to see your results here.")}</p>
              </div>
            )}
            {rows.length > 0 && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-sm py-md border-b border-border">
                  <div
                    role="group"
                    aria-label={tr("Assessment type")}
                    className="flex flex-wrap gap-xs"
                  >
                    {["All", "Writing", "Reading", "Listening", "Diagnostic & Transfer"].map(
                      (label) => (
                        <button
                          key={label}
                          className="ui-button aria-pressed:!bg-[#19191D] aria-pressed:!text-white"
                          aria-pressed={kind === label}
                          onClick={() => setKind(label)}
                        >
                          {label}
                        </button>
                      ),
                    )}
                  </div>
                  <select
                    className="ui-control bg-background rounded-xl pl-md max-w-full"
                    aria-label={tr("Assessment status")}
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    <option value="">All statuses</option>
                    {[...new Set([...statuses, status])].filter(Boolean).map((state) => (
                      <option key={state} value={state}>
                        {displayLabel(state)}
                      </option>
                    ))}
                  </select>
                </div>
                {!filtered.length && (
                  <div className="ui-empty">
                    <p>{tr("No assessments match these filters.")}</p>
                    <button
                      className="ui-button"
                      onClick={() => {
                        setKind("All");
                        setStatus("");
                      }}
                    >
                      {tr("Clear filters")}
                    </button>
                  </div>
                )}
                {filtered.map((row) => {
                  const attempt = attempts.get(row.attemptId);
                  const isBank = objective(row);
                  const label = listening(row)
                    ? "Listening"
                    : reading(row)
                      ? "Reading"
                      : attempt
                        ? displayLabel(attempt.contentType)
                        : isBank
                          ? "Diagnostic & Transfer"
                          : "Writing assessment";
                  return (
                    <article key={row.id} className="ui-list-row [overflow-wrap:anywhere]">
                      <div className="min-w-0 flex-1 basis-64">
                        <div className="flex flex-wrap items-center gap-sm mb-xs">
                          <span className="text-sm font-semibold text-primary">{label}</span>
                          <StatusBadge state={row.status} />
                        </div>
                        {attempt?.title && <h3>{attempt.title}</h3>}
                        <p className="ui-meta">
                          <time dateTime={row.createdAt}>
                            {new Date(row.createdAt).toLocaleString(undefined, {
                              dateStyle: "medium",
                              timeStyle: "short",
                            })}
                          </time>
                          {!isBank && (
                            <span>
                              {tr("Revision")} {row.revision}
                            </span>
                          )}
                        </p>
                      </div>
                      <button className="ui-button" onClick={() => open(row)}>
                        {row.status === "COMPLETED"
                          ? isBank
                            ? "View results"
                            : "View feedback"
                          : "View status"}
                      </button>
                    </article>
                  );
                })}
              </>
            )}
          </section>
        </details>
        <aside className="flex items-center gap-sm text-sm text-on-surface-variant">
          <LockKeyhole size={16} className="shrink-0" aria-hidden />
          {tr(
            "Timed practice uses reviewed sections. Only Listening and Reading receive automatic scores.",
          )}
        </aside>
      </div>
    </AppShell>
  );
}
