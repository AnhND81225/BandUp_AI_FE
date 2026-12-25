import { tr } from "../../i18n";
import { StatusBadge, displayLabel } from "../../components/common/StatusBadge";
import { useEffect, useState } from "react";
import { api } from "../../services/api";
import {
  type RagStatus,
  type RagCase,
  type RagReport,
  type RagGate,
  type GenerationJob,
  knowledgeCommand,
} from "../../services/knowledge";
import { RagIndexPanel } from "./RagIndexPanel";
import { RagDebugger } from "./RagDebugger";
import { RagEvaluationPanel } from "./RagEvaluationPanel";

export function RagAdminView({
  permissions,
  corpusRevision,
}: {
  permissions: string[];
  corpusRevision: number;
}) {
  const canAuthor = permissions.includes("content:author"),
    canReview = permissions.includes("content:review"),
    canPublish = permissions.includes("content:publish");
  const [status, setStatus] = useState<RagStatus | null>(null),
    [cases, setCases] = useState<RagCase[]>([]),
    [reports, setReports] = useState<RagReport[]>([]),
    [gates, setGates] = useState<RagGate[]>([]),
    [jobs, setJobs] = useState<GenerationJob[]>([]);
  const [attempt, setAttempt] = useState(0),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const refresh = () => setAttempt((n) => n + 1);
  useEffect(() => {
    const controller = new AbortController();
    setBusy(true);
    setError("");
    Promise.all([
      canPublish
        ? api<RagStatus>("/admin/content/rag", { signal: controller.signal })
        : Promise.resolve(null),
      api<RagCase[]>("/admin/content/rag/cases", { signal: controller.signal }),
      api<RagReport[]>("/admin/content/rag/reports", { signal: controller.signal }),
      canPublish
        ? api<RagGate[]>("/admin/content/rag/gates", { signal: controller.signal })
        : Promise.resolve([]),
      api<GenerationJob[]>("/admin/content/knowledge/generations", { signal: controller.signal }),
    ])
      .then(([s, c, r, g, j]) => {
        if (!controller.signal.aborted) {
          setStatus(s);
          setCases(c);
          setReports(r);
          setGates(g);
          setJobs(j);
        }
      })
      .catch((reason) => {
        if (!controller.signal.aborted) {
          setStatus(null);
          setCases([]);
          setReports([]);
          setGates([]);
          setJobs([]);
          setError(reason.message || "RAG operations unavailable.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, [attempt, canPublish]);
  return (
    <section className="border-t border-border pt-lg flex flex-col gap-lg">
      <div className="ui-section-head">
        <h2 className="font-title text-title-lg">{tr("Knowledge & RAG operations")}</h2>
        <button className="ui-button" disabled={busy} onClick={refresh}>
          {tr("Refresh operation status")}
        </button>
      </div>
      {busy ? (
        <p role="status">{tr("Loading saved operations…")}</p>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : (
        <>
          {status ? (
            <>
              <RagIndexPanel status={status} onSaved={refresh} />
              <details className="ui-panel p-md">
                <summary className="cursor-pointer font-semibold">{tr("Test retrieval")}</summary>
                <RagDebugger corpusRevision={corpusRevision} />
              </details>
            </>
          ) : null}
          <details className="ui-panel p-md">
            <summary className="cursor-pointer font-semibold">
              {tr("Generated draft jobs (")}
              {jobs.length})
            </summary>
            {jobs.length === 0 ? (
              <p>No generation jobs visible to your identity.</p>
            ) : (
              jobs.map((job) => (
                <details key={job.id} className="ui-panel border border-border rounded p-md">
                  <summary>
                    {job.id} · <StatusBadge state={job.state} />
                  </summary>
                  <p>
                    {job.error_code && displayLabel(job.error_code)}
                    {job.diagnostic
                      ? job.state === "COMPLETED"
                        ? "Private suggestion · Load this job ID in the diagnostic bank."
                        : "Diagnostic suggestion"
                      : "Draft version · " + (job.version_id || "Not created")}
                  </p>
                  {job.provenance ? (
                    <pre className="text-body-sm overflow-auto max-h-96">
                      {JSON.stringify(job.provenance, null, 2)}
                    </pre>
                  ) : null}
                  {canAuthor && job.state === "FAILED" ? (
                    <button
                      className="ui-button"
                      onClick={async () => {
                        const reason = window.prompt(
                          "Reason for retry (saved provider outcome will be checked first)",
                        );
                        if (!reason?.trim()) return;
                        try {
                          await knowledgeCommand(`/knowledge/generations/${job.id}/retry`, {
                            expectedVersion: job.version,
                            reason,
                          });
                          refresh();
                        } catch (error) {
                          setError(
                            error instanceof Error ? error.message : "Unable to confirm retry.",
                          );
                        }
                      }}
                    >
                      {tr("Retry eligible job")}
                    </button>
                  ) : null}
                </details>
              ))
            )}
          </details>
          <details className="ui-panel p-md">
            <summary className="cursor-pointer font-semibold">
              {tr("Evaluation and release gates")}
            </summary>
            <RagEvaluationPanel
              cases={cases}
              reports={reports}
              gates={gates}
              canAuthor={canAuthor}
              canReview={canReview}
              canPublish={canPublish}
              onSaved={refresh}
            />
          </details>
        </>
      )}
    </section>
  );
}
