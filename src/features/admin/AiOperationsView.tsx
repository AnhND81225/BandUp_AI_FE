import { StatusBadge, displayLabel } from "../../components/common/StatusBadge";
import { UsageCharts } from "./UsageCharts";
import { loadAdminUsage, type UsageSummary, type UsageDay } from "../../services/admin";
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
export function AiOperationsView({ tab, permissions }: { tab: string; permissions: string[] }) {
  const [summary, setSummary] = useState<UsageSummary | null>(null);
  const [usageDays, setUsageDays] = useState<UsageDay[]>([]);
  const [jobState, setJobState] = useState("");
  const [loading, setLoading] = useState(true);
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
    setLoading(true);
    async function load() {
      if (tab === "Overview") {
        const to = new Date(),
          from = new Date(to.getTime() - Number(days) * 86400000);
        const result = await loadAdminUsage(from, to, abort.signal);
        if (!abort.signal.aborted) {
          setSummary(result.summary);
          setUsageDays(result.days);
        }
      } else if (tab === "AI Jobs") {
        const [ai, assessment] = await Promise.all([
          api<Job[]>("/admin/ai/jobs", { signal: abort.signal }),
          api<(Job & { ownerService: string })[]>("/admin/assessment/jobs", {
            signal: abort.signal,
          }),
        ]);
        if (abort.signal.aborted) return;
        setJobs([...ai, ...assessment.map((j) => ({ ...j, ownerService: "assessment" }))]);
      } else if (tab === "Quotas") {
        const items = await api<Policy[]>("/admin/ai/quotas", { signal: abort.signal });
        if (!abort.signal.aborted) setPolicies(items);
      }
    }
    load()
      .catch((reason) => {
        if (!abort.signal.aborted) setError(reason.message);
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoading(false);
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
  const states = [...new Set(jobs.map((job) => job.state))].sort();
  const activeState = states.includes(jobState) ? jobState : "";
  const visibleJobs = activeState ? jobs.filter((job) => job.state === activeState) : jobs;
  if (!read) return <p role="status">This account has no AI operation read permission.</p>;
  return (
    <section className="flex flex-col gap-md">
      <div className="ui-actions">
        {tab === "AI Jobs" && states.length > 0 && (
          <label>
            Job status
            <select
              className="ui-control"
              value={activeState}
              onChange={(e) => setJobState(e.target.value)}
            >
              <option value="">All statuses</option>
              {states.map((state) => (
                <option key={state} value={state}>
                  {displayLabel(state)}
                </option>
              ))}
            </select>
          </label>
        )}
        <button
          className="ui-button"
          disabled={busy || loading}
          onClick={() => setRefresh((n) => n + 1)}
        >
          Refresh operational data
        </button>
      </div>
      {loading && tab !== "Overview" && (
        <p role="status" className="brand-loading">
          Loading records…
        </p>
      )}
      {error ? <p role="alert">{error}</p> : null}
      {tab === "Overview" ? (
        <>
          <label>
            Usage range
            <select
              aria-label="Usage range"
              className="ui-control"
              value={days}
              onChange={(e) => setDays(e.target.value)}
            >
              <option value="1">Last day</option>
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
            </select>
          </label>
          {summary ? (
            <UsageCharts summary={summary} days={usageDays} />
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
          {!loading && !jobs.length && !error ? <p>No AI jobs recorded.</p> : null}
          {visibleJobs.map((job) => (
            <article
              key={`${job.ownerService}:${job.id}`}
              className="ui-panel admin-record border border-border rounded p-md"
            >
              <div>
                <p>
                  {displayLabel(job.ownerService || "AI")} ·{" "}
                  {displayLabel(job.feature || "Assessment")} <StatusBadge state={job.state} />
                </p>
                <p className="break-all">{job.id}</p>
                <p>{job.errorCode || job.error_code}</p>
              </div>
              {operate ? (
                <div className="ui-actions">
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
                    className="ui-button ui-danger"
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
          {!loading && !error && !policies.length && <p>No quota policies found.</p>}
          {policies.map((policy) => (
            <article
              key={policy.id}
              className="ui-panel admin-record border border-border rounded p-md"
            >
              <div>
                <h4>
                  {displayLabel(policy.scope)} ·{" "}
                  {/^[A-Z][A-Z_0-9]*$/.test(policy.scope_key)
                    ? displayLabel(policy.scope_key)
                    : policy.scope_key}
                </h4>
                <p>
                  <StatusBadge state={policy.enabled ? "ENABLED" : "DISABLED"} /> ·{" "}
                  {policy.max_requests} requests / {policy.max_tokens} tokens per UTC day ·{" "}
                  {policy.max_concurrent} concurrent
                </p>
              </div>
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
