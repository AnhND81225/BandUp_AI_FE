import type { AdminConsoleState } from "./useAdminConsole";
import { formatCompactTokens } from "./adminUtils";

export function AdminQuotas({ state }: { state: AdminConsoleState }) {
  const {
    quotas,
    editingQuotaId,
    setEditingQuotaId,
    quotaLimitDraft,
    setQuotaLimitDraft,
    activeOperator,
    canManageQuotas,
    handleSaveQuota,
    handleToggleEnforcement,
    handleResetQuotaUsage
  } = state;
  return (
    <section className="min-w-0 bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col gap-lg">
      <div className="flex flex-wrap items-center justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <h2 className="font-title text-title-lg text-on-surface">
            Tier Quotas &amp; Rate-Limit Policies
          </h2>
          <p className="font-body text-body-sm text-on-surface-secondary">
            Control daily request limits, concurrency caps, and soft-throttle vs hard-stop behavior per learner tier.
          </p>
        </div>
        {!canManageQuotas ? (
          <span className="px-md py-xs rounded-sm bg-warning-container text-on-warning-container font-label text-label-sm">
            Read-only for {activeOperator.roleName}
          </span>
        ) : null}
      </div>

      <div className="flex flex-col gap-md">
        {quotas.map((q) => {
          const pct = Math.min(100, Math.round((q.used / Math.max(1, q.limit)) * 100));
          const isEditing = editingQuotaId === q.id;
          return (
            <article
              key={q.id}
              className="p-lg rounded-md bg-background border border-border flex flex-col lg:flex-row lg:items-center lg:justify-between gap-md"
            >
              <div className="flex flex-col gap-xs min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-sm font-label text-label-sm text-on-surface-secondary">
                  <span className="text-primary">{q.tier}</span>
                  <span aria-hidden="true">·</span>
                  <span>{q.metric}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    Monthly cap: {formatCompactTokens(q.monthlyTokenCap)} tok
                  </span>
                </div>
                <h3 className="font-title text-title-md text-on-surface">
                  {q.feature}
                </h3>
                <div className="flex items-center gap-md pt-xs max-w-md">
                  <div className="flex-1 h-2 rounded-full bg-surface-subtle overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        pct >= 80 ? "bg-warning" : "bg-primary"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="font-mono text-label-sm text-on-surface tabular-nums whitespace-nowrap">
                    {q.used} / {q.limit} {q.unit}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-sm shrink-0">
                {isEditing ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSaveQuota(q.id);
                    }}
                    className="flex items-center gap-xs"
                  >
                    <input
                      type="number"
                      min={1}
                      value={quotaLimitDraft}
                      onChange={(e) => setQuotaLimitDraft(e.target.value)}
                      aria-label={`New limit for ${q.feature}`}
                      className="w-20 rounded border border-border bg-surface px-sm py-xs font-mono text-body-sm tabular-nums"
                    />
                    <button
                      type="submit"
                      disabled={!canManageQuotas}
                      className="px-md py-xs rounded bg-primary text-on-primary font-label text-label-sm"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingQuotaId(null)}
                      className="px-sm py-xs rounded border border-border bg-surface text-on-surface-secondary font-label text-label-sm"
                    >
                      Cancel
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    disabled={!canManageQuotas}
                    onClick={() => {
                      setEditingQuotaId(q.id);
                      setQuotaLimitDraft(String(q.limit));
                    }}
                    className="px-md py-xs rounded border border-border bg-surface text-on-surface font-label text-label-sm disabled:opacity-50 hover:bg-surface-subtle whitespace-nowrap"
                  >
                    Edit Limit
                  </button>
                )}

                <button
                  type="button"
                  disabled={!canManageQuotas}
                  onClick={() => handleToggleEnforcement(q)}
                  className={`px-md py-xs rounded font-label text-label-sm whitespace-nowrap ${
                    q.enforcement === "Hard Stop"
                      ? "bg-warning-container text-on-warning-container"
                      : "bg-primary-container text-on-primary-container"
                  }`}
                >
                  {q.enforcement}
                </button>

                <button
                  type="button"
                  disabled={!canManageQuotas}
                  onClick={() => handleResetQuotaUsage(q)}
                  className="px-md py-xs rounded border border-border bg-surface text-on-surface-secondary font-label text-label-sm disabled:opacity-50 hover:bg-surface-subtle whitespace-nowrap"
                >
                  Reset Usage
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
