import { tr } from "../../i18n";
import type { AdminConsoleState } from "./useAdminConsole";
import { JOB_STATUS_STYLES } from "./adminUtils";

export function AdminJobs({ state }: { state: AdminConsoleState }) {
  const {
    canViewLedger,
    canOperateJobs,
    jobFilter,
    setJobFilter,
    jobSearch,
    setJobSearch,
    setSelectedJobId,
    handleRetryJob,
    handleCancelJob,
    filteredJobs,
    selectedJob,
  } = state;
  return (
    <section className="grid grid-cols-1 xl:grid-cols-12 gap-xl items-start">
      <article className="min-w-0 xl:col-span-8 bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col gap-lg">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-md">
          <div
            role="group"
            aria-label={tr("Filter AI jobs by status")}
            className="flex flex-wrap items-center gap-xs p-xs rounded-md bg-background border border-border"
          >
            {(["all", "failed", "running", "queued", "completed", "cancelled"] as const).map(
              (st) => {
                const active = jobFilter === st;
                return (
                  <button
                    key={st}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setJobFilter(st)}
                    className={`px-md py-xs rounded-sm font-label text-label-sm capitalize whitespace-nowrap ${
                      active
                        ? "bg-primary-container text-on-primary-container"
                        : "text-on-surface-secondary hover:text-on-surface"
                    }`}
                  >
                    {st}
                  </button>
                );
              },
            )}
          </div>

          <input
            type="search"
            value={jobSearch}
            onChange={(e) => setJobSearch(e.target.value)}
            placeholder={tr("Search job ID, email, model...")}
            aria-label={tr("Search AI jobs")}
            className="w-full md:w-64 rounded border border-border bg-background px-md py-sm font-body text-body-sm text-on-surface placeholder:text-on-surface-secondary focus:border-primary focus:outline-none"
          />
        </div>

        {filteredJobs.length === 0 ? (
          <div className="p-xl text-center border border-border rounded-md bg-background flex flex-col items-center gap-sm">
            <span className="font-title text-title-md text-on-surface">
              {tr("No AI jobs match this filter")}
            </span>
            <button
              type="button"
              onClick={() => {
                setJobFilter("all");
                setJobSearch("");
              }}
              className="px-md py-xs rounded bg-primary-container text-on-primary-container font-label text-label-sm"
            >
              {tr("Reset filters")}
            </button>
          </div>
        ) : (
          <div
            role="region"
            aria-label={tr("AI jobs")}
            tabIndex={0}
            className="overflow-x-auto min-w-0 max-w-full"
          >
            <table aria-label={tr("AI jobs")} className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-border font-label text-label-sm text-on-surface-secondary">
                  <th className="py-sm pr-md">{tr("Job ID")}</th>
                  <th className="py-sm px-md">{tr("Endpoint / Model")}</th>
                  <th className="py-sm px-md">{tr("Learner")}</th>
                  <th className="py-sm px-md text-right">{tr("In / Out")}</th>
                  <th className="py-sm px-md text-right">{tr("Latency")}</th>
                  <th className="py-sm px-md">{tr("Status")}</th>
                  <th className="py-sm pl-md text-right">{tr("Actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-body text-body-sm">
                {filteredJobs.map((job) => {
                  const st = JOB_STATUS_STYLES[job.status];
                  const isSelected = selectedJob?.id === job.id;
                  return (
                    <tr
                      key={job.id}
                      className={`transition-colors duration-150 ${
                        isSelected ? "bg-primary-container/40" : "hover:bg-background"
                      }`}
                    >
                      <td className="py-md pr-md font-mono text-label-md text-on-surface whitespace-nowrap">
                        <button
                          type="button"
                          aria-label={`Select ${job.id}`}
                          aria-pressed={isSelected}
                          onClick={() => setSelectedJobId(job.id)}
                          className="text-primary hover:underline font-mono"
                        >
                          {job.id}
                        </button>
                      </td>
                      <td className="py-md px-md">
                        <div className="flex flex-col">
                          <span className="font-label text-label-sm text-on-surface">
                            {job.endpoint}
                          </span>
                          <span className="font-mono text-label-sm text-on-surface-secondary">
                            {job.model}
                          </span>
                        </div>
                      </td>
                      <td className="py-md px-md text-on-surface-secondary whitespace-nowrap">
                        {job.learnerEmail} · {job.plan}
                      </td>
                      <td className="py-md px-md text-right font-mono tabular-nums whitespace-nowrap">
                        {canViewLedger ? `${job.inputTokens} / ${job.outputTokens}` : "Restricted"}
                      </td>
                      <td className="py-md px-md text-right font-mono tabular-nums text-on-surface-secondary whitespace-nowrap">
                        {job.latencyMs}ms
                      </td>
                      <td className="py-md px-md whitespace-nowrap">
                        <span
                          className={`px-sm py-xs rounded-sm font-label text-label-sm ${st.cls}`}
                        >
                          {st.label}
                        </span>
                      </td>
                      <td className="py-md pl-md text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-xs">
                          {job.status === "failed" ? (
                            <button
                              type="button"
                              disabled={!canOperateJobs}
                              onClick={() => handleRetryJob(job)}
                              className="px-sm py-xs rounded bg-primary text-on-primary font-label text-label-sm disabled:opacity-50 hover:opacity-95"
                            >
                              {tr("Retry")}
                            </button>
                          ) : null}
                          {job.status === "queued" || job.status === "running" ? (
                            <button
                              type="button"
                              disabled={!canOperateJobs}
                              onClick={() => handleCancelJob(job)}
                              className="px-sm py-xs rounded border border-border bg-surface text-on-surface-secondary font-label text-label-sm disabled:opacity-50 hover:bg-surface-subtle"
                            >
                              {tr("Cancel")}
                            </button>
                          ) : null}
                          <button
                            type="button"
                            aria-label={`Inspect ${job.id}`}
                            onClick={() => setSelectedJobId(job.id)}
                            className="px-sm py-xs rounded border border-border bg-surface text-on-surface font-label text-label-sm disabled:opacity-50 hover:bg-surface-subtle"
                          >
                            {tr("Inspect")}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </article>

      {/* Job Inspector Panel */}
      <aside className="min-w-0 xl:col-span-4 bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col gap-md">
        <h2 className="font-title text-title-lg text-on-surface">Job Payload Inspector</h2>
        {selectedJob ? (
          <div className="flex flex-col gap-md">
            <div className="p-md rounded-md bg-background border border-border flex flex-col gap-xs">
              <span className="font-mono text-label-md text-primary">
                {selectedJob.id} · {selectedJob.createdAt}
              </span>
              <span className="font-body text-body-sm text-on-surface">
                {selectedJob.payloadSummary}
              </span>
            </div>

            <dl className="flex flex-col gap-sm font-body text-body-sm">
              <div className="flex justify-between gap-sm">
                <dt className="text-on-surface-secondary">Provider</dt>
                <dd className="font-label text-on-surface">{selectedJob.provider}</dd>
              </div>
              <div className="flex justify-between gap-sm">
                <dt className="text-on-surface-secondary">Input / Output</dt>
                <dd className="font-mono tabular-nums text-on-surface">
                  {canViewLedger
                    ? `${selectedJob.inputTokens} / ${selectedJob.outputTokens} tokens`
                    : "Restricted"}
                </dd>
              </div>
              <div className="flex justify-between gap-sm">
                <dt className="text-on-surface-secondary">Estimated Cost</dt>
                <dd className="font-mono tabular-nums text-on-surface">
                  {canViewLedger ? `$${selectedJob.costUsd.toFixed(4)}` : "Restricted"}
                </dd>
              </div>
            </dl>

            {selectedJob.errorDetail ? (
              <div className="p-md rounded-md bg-error-container border border-border flex flex-col gap-xs">
                <span className="font-label text-label-sm text-on-error-container">
                  Failure Trace
                </span>
                <p className="font-mono text-body-sm text-on-error-container break-words">
                  {selectedJob.errorDetail}
                </p>
              </div>
            ) : null}
          </div>
        ) : (
          <p className="font-body text-body-sm text-on-surface-secondary">
            Select any AI job row to inspect token usage and trace output.
          </p>
        )}
      </aside>
    </section>
  );
}
