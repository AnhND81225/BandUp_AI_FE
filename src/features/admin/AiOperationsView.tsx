import { RagMetricsView } from "./RagMetricsView";
import { useEffect, useState } from "react";
import { api } from "../../services/api";
interface Job {
  id: string;
  ownerService?: string;
  feature?: string;
  state: string;
  version?: number;
  errorCode?: string;
  error_code?: string;
}
interface Policy {
  id: string;
  scope: string;
  scope_key: string;
  enabled: boolean;
  version: number;
  max_requests: number;
  max_tokens: number;
  max_input_tokens: number;
  max_output_tokens: number;
  max_concurrent: number;
  spend_usd: number | null;
}
interface Summary {
  requests: number;
  audioRequests: number;
  audioSeconds: number | null;
  unknownAudioRequests: number;
  inputTokens: number;
  outputTokens: number;
  unknownUsageRequests: number;
  simulatedRequests: number;
  unknownCostRequests: number;
  estimatedCostUsd: number | null;
  p95LatencyMs: number | null;
  asOf: string;
}
export function AiOperationsView({ tab, permissions }: { tab: string; permissions: string[] }) {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [reason, setReason] = useState("");
  const [days, setDays] = useState("1");
  const read = permissions.includes("ai:usage:read"),
    operate = permissions.includes("ai:jobs:operate"),
    budget = permissions.includes("ai:budget:manage");
  useEffect(() => {
    if (!read) return;
    const abort = new AbortController();
    setError("");
    setSummary(null);
    async function load() {
      if (tab === "Overview") {
        const to = new Date(),
          from = new Date(to.getTime() - Number(days) * 86400000);
        setSummary(
          await api(
            `/admin/ai/usage/summary?from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`,
            { signal: abort.signal },
          ),
        );
      } else if (tab === "AI Jobs") {
        const [ai, assessment] = await Promise.all([
          api<Job[]>("/admin/ai/jobs", { signal: abort.signal }),
          api<(Job & { ownerService: string })[]>("/admin/assessment/jobs", {
            signal: abort.signal,
          }),
        ]);
        setJobs([...ai, ...assessment.map((j) => ({ ...j, ownerService: "assessment" }))]);
      } else if (tab === "Quotas")
        setPolicies(await api("/admin/ai/quotas", { signal: abort.signal }));
    }
    load().catch((reason) => {
      if (!abort.signal.aborted) setError(reason.message);
    });
    return () => abort.abort();
  }, [tab, refresh, days, read]);
  async function jobAction(job: Job, action: "retry" | "cancel") {
    if (!reason.trim()) return;
    setBusy(true);
    try {
      const owner = job.ownerService === "assessment" ? "assessment" : "ai";
      await api(`/admin/${owner}/jobs/${job.id}/${action}`, {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({ expectedVersion: job.version, reason }),
      });
      setRefresh((n) => n + 1);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Refresh the saved job before retrying the operation.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function toggle(policy: Policy) {
    setBusy(true);
    try {
      await api(`/admin/ai/quotas/${policy.id}`, {
        method: "PATCH",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({
          expectedVersion: policy.version,
          enabled: !policy.enabled,
          maxRequests: policy.max_requests,
          maxTokens: policy.max_tokens,
          maxInputTokens: policy.max_input_tokens,
          maxOutputTokens: policy.max_output_tokens,
          maxConcurrent: policy.max_concurrent,
          spendUsd: policy.spend_usd,
          reason,
        }),
      });
      setRefresh((n) => n + 1);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Reload the current quota policy before retrying.",
      );
    } finally {
      setBusy(false);
    }
  }
  if (!read) return <p role="status">This account has no AI operation read permission.</p>;
  return (
    <section className="flex flex-col gap-md">
      <button className="ui-button" disabled={busy} onClick={() => setRefresh((n) => n + 1)}>
        Refresh operational data
      </button>
      {error ? <p role="alert">{error}</p> : null}
      {tab === "Overview" ? (
        <>
          <label>
            Usage range
            <select className="ui-control" value={days} onChange={(e) => setDays(e.target.value)}>
              <option value="1">Last day</option>
              <option value="7">Last7 days</option>
              <option value="30">Last30 days</option>
            </select>
          </label>
          {summary ? (
            <dl className="grid grid-cols-2 gap-md">
              <div>
                <dt>Provider calls</dt>
                <dd>{summary.requests}</dd>
              </div>
              <div>
                <dt>Input / output tokens</dt>
                <dd>
                  {summary.inputTokens} / {summary.outputTokens}
                </dd>
              </div>
              <div>
                <dt>Audio usage (seconds)</dt>
                <dd>
                  {summary.audioSeconds ?? "No reported seconds"} · {summary.audioRequests ?? 0}{" "}
                  calls · {summary.unknownAudioRequests ?? 0} with unknown duration
                </dd>
              </div>
              <div>
                <dt>Estimated USD</dt>
                <dd>
                  {summary.estimatedCostUsd === null ? "Unknown" : summary.estimatedCostUsd} ·{" "}
                  {summary.unknownCostRequests} calls without a cost estimate
                </dd>
              </div>
              <div>
                <dt>Usage coverage</dt>
                <dd>
                  {summary.unknownUsageRequests} unknown · {summary.simulatedRequests} simulated
                </dd>
              </div>
              <div>
                <dt>Recorded call latency p95</dt>
                <dd>
                  {summary.p95LatencyMs === null ? "No measurement" : `${summary.p95LatencyMs}ms`}
                </dd>
              </div>
              <div>
                <dt>Updated</dt>
                <dd>{new Date(summary.asOf).toLocaleString()}</dd>
              </div>
            </dl>
          ) : (
            <p role="status">{error ? "Usage could not be loaded." : "Loading usage…"}</p>
          )}
        </>
      ) : null}
      {(operate && tab === "AI Jobs") || (budget && tab === "Quotas") ? (
        <label>
          Operation reason
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={2000}
            className="ui-control border border-border rounded p-sm w-full"
          />
        </label>
      ) : null}
      {tab === "AI Jobs" ? (
        <>
          <p>
            Redacted metadata only. Assessment retries go to the owning service. Running
            cancellation may still incur provider usage.
          </p>
          {!jobs.length && !error ? <p>No AI jobs recorded.</p> : null}
          {jobs.map((job) => (
            <article
              key={`${job.ownerService}:${job.id}`}
              className="ui-panel border border-border rounded p-md"
            >
              <p>
                {job.ownerService} · {job.feature || "Assessment"} · {job.state}
              </p>
              <p className="break-all">{job.id}</p>
              <p>{job.errorCode || job.error_code}</p>
              {operate ? (
                <div className="flex gap-md">
                  <button
                    className="ui-button"
                    disabled={
                      busy ||
                      !reason.trim() ||
                      !["FAILED", "REVIEW_NEEDED", "CANCELLED"].includes(job.state) ||
                      (job.ownerService !== "assessment" && job.feature === "ASSESSMENT")
                    }
                    onClick={() => jobAction(job, "retry")}
                  >
                    Retry job
                  </button>
                  <button
                    className="ui-button"
                    disabled={
                      busy ||
                      !reason.trim() ||
                      !["QUEUED", "RUNNING", "WAITING"].includes(job.state)
                    }
                    onClick={() => jobAction(job, "cancel")}
                  >
                    Cancel job
                  </button>
                </div>
              ) : null}
            </article>
          ))}
        </>
      ) : null}
      {tab === "Quotas" ? (
        <>
          <p>
            Policies are server-owned; the most restrictive applicable cap wins. Enabling a
            zero-budget policy does not grant paid usage. Policy creation and rate-card review use
            the documented API.
          </p>
          {policies.map((policy) => (
            <article key={policy.id} className="ui-panel border border-border rounded p-md">
              <h4>
                {policy.scope} · {policy.scope_key}
              </h4>
              <p>
                {policy.enabled ? "Enabled" : "Disabled"} · {policy.max_requests} requests /{" "}
                {policy.max_tokens} tokens per UTC day · {policy.max_concurrent} concurrent
              </p>
              {budget ? (
                <button
                  className="ui-button"
                  disabled={busy || !reason.trim()}
                  onClick={() => toggle(policy)}
                >
                  {policy.enabled ? "Disable policy" : "Enable policy"}
                </button>
              ) : null}
            </article>
          ))}
        </>
      ) : null}
      {tab === "Overview" || (tab === "AI Jobs" && operate) ? (
        <RagMetricsView operate={tab === "AI Jobs" && operate} />
      ) : null}
    </section>
  );
}
