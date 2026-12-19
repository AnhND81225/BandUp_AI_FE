import { tr } from "../../i18n";
import type { AdminConsoleState } from "./useAdminConsole";
import { ERROR_STATUS_STYLES } from "./adminUtils";

export function AdminErrors({ state }: { state: AdminConsoleState }) {
  const {
    canTriageErrors,
    handleInspectRelatedJob,
    errors,
    errorCategoryFilter,
    setErrorCategoryFilter,
    copiedErrorId,
    handleUpdateErrorStatus,
    handleCopyErrorTrace,
    filteredErrors,
  } = state;
  return (
    <section className="flex flex-col gap-lg">
      <div className="flex flex-wrap items-center justify-between gap-md">
        <div
          role="group"
          aria-label={tr("Filter errors by category")}
          className="flex flex-wrap items-center gap-xs p-xs rounded-md bg-surface border border-border"
        >
          {(["all", "Rate Limit", "Schema Validation", "Provider Outage", "Timeout"] as const).map(
            (cat) => {
              const active = errorCategoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setErrorCategoryFilter(cat)}
                  className={`px-md py-xs rounded-sm font-label text-label-sm whitespace-nowrap ${
                    active
                      ? "bg-primary-container text-on-primary-container"
                      : "text-on-surface-secondary hover:text-on-surface"
                  }`}
                >
                  {cat === "all" ? `All (${errors.length})` : cat}
                </button>
              );
            },
          )}
        </div>
      </div>

      <div className="flex flex-col gap-md">
        {filteredErrors.length === 0 ? (
          <p role="status" className="p-lg border border-border rounded">
            {tr("No incidents match this category.")}
          </p>
        ) : null}
        {filteredErrors.map((err) => {
          const st = ERROR_STATUS_STYLES[err.status];
          return (
            <article
              key={err.id}
              className="min-w-0 bg-surface border border-border rounded-lg p-lg shadow-sm flex flex-col gap-md"
            >
              <div className="flex flex-wrap items-start justify-between gap-md">
                <div className="flex flex-col gap-xs">
                  <div className="flex flex-wrap items-center gap-sm font-label text-label-sm text-on-surface-secondary">
                    <span className="font-mono text-on-surface font-semibold">{err.code}</span>
                    <span aria-hidden="true">·</span>
                    <span>{err.provider}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{err.endpoint}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {err.occurrences}x · {err.lastSeen}
                    </span>
                  </div>
                  <p className="font-body text-body-md text-on-surface">{err.message}</p>
                </div>

                <span
                  className={`px-sm py-xs rounded-sm font-label text-label-sm shrink-0 ${st.cls}`}
                >
                  {st.label}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-sm pt-sm border-t border-border">
                <button
                  type="button"
                  onClick={() => {
                    handleInspectRelatedJob(err.relatedJobId);
                  }}
                  className="font-mono text-label-sm text-primary hover:underline"
                >
                  {tr("Inspect")} {err.relatedJobId} →
                </button>

                <div className="flex flex-wrap items-center gap-xs">
                  <button
                    type="button"
                    onClick={() => handleCopyErrorTrace(err)}
                    className="px-md py-xs rounded border border-border bg-surface text-on-surface font-label text-label-sm disabled:opacity-50 hover:bg-surface-subtle whitespace-nowrap"
                  >
                    {copiedErrorId === err.id ? "Copied JSON" : "Copy Trace"}
                  </button>
                  {err.status === "open" ? (
                    <button
                      type="button"
                      disabled={!canTriageErrors}
                      onClick={() => handleUpdateErrorStatus(err, "acknowledged")}
                      className="px-md py-xs rounded bg-warning-container text-on-warning-container font-label text-label-sm whitespace-nowrap"
                    >
                      {tr("Acknowledge")}
                    </button>
                  ) : null}
                  {err.status !== "resolved" ? (
                    <button
                      type="button"
                      disabled={!canTriageErrors}
                      onClick={() => handleUpdateErrorStatus(err, "resolved")}
                      className="px-md py-xs rounded bg-primary text-on-primary font-label text-label-sm disabled:opacity-50 hover:opacity-95 whitespace-nowrap"
                    >
                      {tr("Mark Resolved")}
                    </button>
                  ) : null}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
