import { StatusBadge, displayLabel } from "../../components/common/StatusBadge";
import { useEffect, useState } from "react";
import { api } from "../../services/api";
import { knowledgeCommand } from "../../services/knowledge";

interface Metrics {
  retrieval: { requests: number; noContext: number; p95Ms: number | null; window: string };
  reports: Array<{
    id: string;
    state: string;
    providerMode: string | null;
    model: string;
    metrics: Record<string, unknown> | null;
  }>;
}
interface IngestJob {
  id: string;
  state: string;
  version: number;
  attempts: number;
  error_code: string | null;
}
export function RagMetricsView({ operate }: { operate: boolean }) {
  const [metrics, setMetrics] = useState<Metrics | null>(null),
    [jobs, setJobs] = useState<IngestJob[]>([]),
    [attempt, setAttempt] = useState(0),
    [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    setBusy(true);
    setError("");
    Promise.all([
      api<Metrics>("/admin/content/rag/metrics", { signal: controller.signal }),
      operate
        ? api<IngestJob[]>("/admin/content/knowledge/ingestion-jobs", { signal: controller.signal })
        : Promise.resolve([]),
    ])
      .then(([m, j]) => {
        if (!controller.signal.aborted) {
          setMetrics(m);
          setJobs(j);
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setMetrics(null);
          setJobs([]);
          setError(error.message || "RAG metrics unavailable.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, [attempt, operate]);
  async function retry(job: IngestJob) {
    if (!reason.trim()) {
      setError("Provide a reason before retrying.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await knowledgeCommand(`/knowledge/ingestion-jobs/${job.id}/retry`, {
        expectedVersion: job.version,
        reason,
      });
      setAttempt((n) => n + 1);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Retry could not be confirmed. Reload the saved status.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="border-t border-border pt-lg flex flex-col gap-md">
      <div className="flex justify-between">
        <h3 className="font-title text-title-lg">RAG quality metrics</h3>
        <button disabled={busy} className="ui-button" onClick={() => setAttempt((n) => n + 1)}>
          Refresh RAG metrics
        </button>
      </div>
      {busy ? (
        <p role="status">Loading RAG metrics…</p>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : metrics ? (
        <>
          <p>
            Last 24h: {metrics.retrieval.requests} retrievals · {metrics.retrieval.noContext}{" "}
            without context · retrieval p95{" "}
            {metrics.retrieval.p95Ms === null ? "unavailable" : `${metrics.retrieval.p95Ms}ms`}{" "}
            (embedding excluded).
          </p>
          <p>
            Provider usage and estimated cost appear in the AI ledger. Simulated reports do not
            certify production quality.
          </p>
          {metrics.reports.map((report) => (
            <details key={report.id}>
              <summary>
                {report.id} · <StatusBadge state={report.state} /> ·{" "}
                {displayLabel(report.providerMode || "Pending")}
              </summary>
              <pre className="text-body-sm max-h-80 overflow-auto">
                {JSON.stringify(report.metrics, null, 2)}
              </pre>
            </details>
          ))}
        </>
      ) : null}
      {operate ? (
        <>
          <h4>Ingestion job operations</h4>
          <label>
            Retry reason
            <input
              maxLength={2000}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className="ui-control block w-full min-w-0 max-w-full border border-border rounded p-sm"
            />
          </label>
          {jobs.map((job) => (
            <p key={job.id} className="break-words">
              {job.id} · <StatusBadge state={job.state} /> · {job.error_code}
              {["FAILED", "CANCELLED"].includes(job.state) && job.attempts < 3 ? (
                <button disabled={busy} className="ui-button ml-md" onClick={() => retry(job)}>
                  Retry ingestion
                </button>
              ) : null}
            </p>
          ))}
        </>
      ) : null}
    </section>
  );
}
