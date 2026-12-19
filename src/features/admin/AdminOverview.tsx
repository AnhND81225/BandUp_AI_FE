import { tr } from "../../i18n";
import type { AdminConsoleState } from "./useAdminConsole";
import { formatCompactTokens, formatUsd, computeRowCost, parseWholeNumber } from "./adminUtils";

export function AdminOverview({ state }: { state: AdminConsoleState }) {
  const {
    timeframe,
    monthlyBudgetUsd,
    setMonthlyBudgetUsd,
    editingBudget,
    setEditingBudget,
    budgetDraft,
    setBudgetDraft,
    primaryProvider,
    setPrimaryProvider,
    batchPaused,
    setBatchPaused,
    setActionBanner,
    activeOperator,
    canManageQuotas,
    canToggleRouting,
    usageRows,
    spendSeries,
    totals,
    maxSeriesCost,
    appendAudit,
    budgetUtilizationPct,
  } = state;
  return (
    <div className="flex flex-col gap-xl">
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-xl items-stretch">
        {/* Spend & Token Trend Chart */}
        <article className="min-w-0 xl:col-span-7 bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col justify-between gap-lg">
          <div className="flex flex-wrap items-start justify-between gap-md">
            <div className="flex flex-col gap-xs">
              <h2 className="font-title text-title-lg text-on-surface">
                Spend &amp; Token Volume ({timeframe})
              </h2>
              <p className="font-body text-body-sm text-on-surface-secondary">
                Illustrative distribution of the sample ledger totals; not a live usage timeline
              </p>
            </div>
            <div className="flex items-center gap-md font-label text-label-sm">
              <span className="inline-flex items-center gap-xs text-primary">
                <span className="w-2.5 h-2.5 rounded-sm bg-primary" /> Input
              </span>
              <span className="inline-flex items-center gap-xs text-on-ai-container">
                <span className="w-2.5 h-2.5 rounded-sm bg-ai-accent" /> Output
              </span>
            </div>
          </div>

          <div className="grid grid-flow-col auto-cols-[minmax(48px,1fr)] gap-md items-end h-52 pt-md overflow-x-auto">
            {spendSeries.map((pt) => {
              const totalK = pt.inputTokensK + pt.outputTokensK;
              const heightPct = Math.max(18, Math.round((pt.costUsd / maxSeriesCost) * 100));
              const inputShare = Math.round((pt.inputTokensK / Math.max(1, totalK)) * 100);
              const outputShare = 100 - inputShare;
              return (
                <div
                  key={pt.label}
                  className="flex flex-col items-center gap-xs h-full justify-end"
                >
                  <span className="font-mono text-label-sm text-on-surface-secondary tabular-nums">
                    {formatUsd(pt.costUsd)}
                  </span>
                  <div
                    className="w-full max-w-[44px] rounded-t overflow-hidden border border-border flex flex-col justify-end"
                    style={{ height: `${heightPct}%` }}
                    title={`${pt.label}: ${pt.inputTokensK.toFixed(1)}K in / ${pt.outputTokensK.toFixed(1)}K out`}
                  >
                    <div className="w-full bg-ai-accent" style={{ height: `${outputShare}%` }} />
                    <div className="w-full bg-primary" style={{ height: `${inputShare}%` }} />
                  </div>
                  <span className="font-label text-label-sm text-on-surface-secondary tabular-nums">
                    {pt.label}
                  </span>
                </div>
              );
            })}
          </div>
        </article>

        {/* Monthly Budget Guardrail & Provider Routing */}
        <article className="min-w-0 xl:col-span-5 bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col justify-between gap-lg">
          <div className="flex flex-col gap-md">
            <div className="flex items-start justify-between gap-sm">
              <div className="flex flex-col gap-xs">
                <h2 className="font-title text-title-lg text-on-surface">
                  Monthly Budget &amp; Failover
                </h2>
                <p className="font-body text-body-sm text-on-surface-secondary">
                  Projected burn vs soft monthly spend ceiling
                </p>
              </div>
              <button
                type="button"
                disabled={!canManageQuotas}
                onClick={() => {
                  setBudgetDraft(String(monthlyBudgetUsd));
                  setEditingBudget((v) => !v);
                }}
                className="px-md py-xs rounded border border-border bg-surface text-on-surface font-label text-label-sm disabled:opacity-50 hover:bg-surface-subtle whitespace-nowrap shrink-0"
              >
                {editingBudget ? tr("Cancel") : "Edit Cap"}
              </button>
            </div>

            {editingBudget ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!canManageQuotas) {
                    setActionBanner(
                      `Permission denied: ${activeOperator.roleName} cannot modify budget caps.`,
                    );
                    return;
                  }
                  const next = parseWholeNumber(budgetDraft, 50);
                  if (next !== null) {
                    setMonthlyBudgetUsd(Math.round(next));
                    setEditingBudget(false);
                    appendAudit(
                      `Updated monthly AI budget cap to $${Math.round(next)}`,
                      "Billing Cap",
                    );
                  } else {
                    setActionBanner("Enter a whole-number monthly budget of at least $50.");
                  }
                }}
                className="flex items-center gap-sm"
              >
                <label htmlFor="budget-cap-input" className="sr-only">
                  Monthly budget cap in USD
                </label>
                <input
                  id="budget-cap-input"
                  type="number"
                  min={50}
                  step={1}
                  value={budgetDraft}
                  onChange={(e) => setBudgetDraft(e.target.value)}
                  className="w-32 rounded border border-border bg-background px-sm py-xs font-mono text-body-sm text-on-surface tabular-nums focus:border-primary focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!canManageQuotas}
                  className="px-md py-xs rounded bg-primary text-on-primary font-label text-label-sm whitespace-nowrap"
                >
                  Save Cap
                </button>
              </form>
            ) : null}

            <div className="flex flex-col gap-xs">
              <div className="flex items-center justify-between font-label text-label-sm tabular-nums">
                <span className="text-on-surface">
                  Projected: {formatUsd(totals.projectedMonthly)}
                </span>
                <span className="text-on-surface-secondary">
                  {budgetUtilizationPct}% of {formatUsd(monthlyBudgetUsd)}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-surface-subtle overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    budgetUtilizationPct > 85 ? "bg-warning" : "bg-primary"
                  }`}
                  style={{ width: `${budgetUtilizationPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-sm pt-md border-t border-border">
            <span className="font-label text-label-md text-on-surface">Operational Guardrails</span>
            <div className="flex flex-wrap items-center justify-between gap-sm">
              <span className="font-body text-body-sm text-on-surface-secondary">
                Primary Evaluation Route
              </span>
              <button
                type="button"
                disabled={!canToggleRouting}
                onClick={() => {
                  if (!canToggleRouting) {
                    setActionBanner(
                      `Permission denied: ${activeOperator.roleName} cannot switch provider routing.`,
                    );
                    return;
                  }
                  const next =
                    primaryProvider === "OpenAI (gpt-4o)" ? "Gemini Fallback" : "OpenAI (gpt-4o)";
                  setPrimaryProvider(next);
                  appendAudit(`Switched primary evaluation route to ${next}`, "Provider Router");
                }}
                className="px-md py-xs rounded border border-border bg-background font-label text-label-sm text-on-surface hover:border-primary whitespace-nowrap"
              >
                {primaryProvider}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-sm">
              <span className="font-body text-body-sm text-on-surface-secondary">
                Cohort Batch Mock Queue
              </span>
              <button
                type="button"
                disabled={!canToggleRouting}
                onClick={() => {
                  if (!canToggleRouting) {
                    setActionBanner(
                      `Permission denied: ${activeOperator.roleName} cannot pause batch workers.`,
                    );
                    return;
                  }
                  const next = !batchPaused;
                  setBatchPaused(next);
                  appendAudit(
                    next ? "Paused Cohort batch AI queue" : "Resumed Cohort batch AI queue",
                    "Worker Pool",
                  );
                }}
                className={`px-md py-xs rounded font-label text-label-sm whitespace-nowrap ${
                  batchPaused
                    ? "bg-warning-container text-on-warning-container"
                    : "bg-success-container text-on-success-container"
                }`}
              >
                {batchPaused ? "Paused (Click to Resume)" : tr("Active")}
              </button>
            </div>
          </div>
        </article>
      </section>

      {/* Input/Output Token & Cost Breakdown Table */}
      <section className="min-w-0 bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col gap-lg">
        <div className="flex flex-wrap items-center justify-between gap-sm">
          <div className="flex flex-col gap-xs">
            <h2 className="font-title text-title-lg text-on-surface">
              Token &amp; Cost Breakdown by Model
            </h2>
            <p className="font-body text-body-sm text-on-surface-secondary">
              Sample rates and token counts for demonstration only; not provider invoices or current
              pricing
            </p>
          </div>
        </div>

        <div
          role="region"
          aria-label="Sample token and cost ledger"
          tabIndex={0}
          className="overflow-x-auto min-w-0 max-w-full"
        >
          <table
            aria-label="Sample token and cost ledger"
            className="w-full border-collapse text-left"
          >
            <thead>
              <tr className="border-b border-border font-label text-label-sm text-on-surface-secondary">
                <th className="py-sm pr-md">Provider &amp; Model</th>
                <th className="py-sm px-md">Feature</th>
                <th className="py-sm px-md text-right">Requests</th>
                <th className="py-sm px-md text-right">Input Tokens</th>
                <th className="py-sm px-md text-right">Output Tokens</th>
                <th className="py-sm px-md text-right">Rate ($/1M In · Out)</th>
                <th className="py-sm px-md text-right">Avg Latency</th>
                <th className="py-sm pl-md text-right">Total Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-body text-body-sm">
              {usageRows.map((row) => {
                const rowCost = computeRowCost(
                  row.inputTokens,
                  row.outputTokens,
                  row.inputPricePer1M,
                  row.outputPricePer1M,
                );
                return (
                  <tr key={row.id} className="hover:bg-background transition-colors duration-150">
                    <td className="py-md pr-md whitespace-nowrap">
                      <div className="flex flex-col">
                        <span className="font-label text-label-md text-on-surface">
                          {row.model}
                        </span>
                        <span className="font-label text-label-sm text-on-surface-secondary">
                          {row.provider}
                        </span>
                      </div>
                    </td>
                    <td className="py-md px-md text-on-surface">{row.feature}</td>
                    <td className="py-md px-md text-right font-mono tabular-nums text-on-surface">
                      {row.requests.toLocaleString()}
                    </td>
                    <td className="py-md px-md text-right font-mono tabular-nums text-primary">
                      {formatCompactTokens(row.inputTokens)}
                    </td>
                    <td className="py-md px-md text-right font-mono tabular-nums text-on-ai-container">
                      {formatCompactTokens(row.outputTokens)}
                    </td>
                    <td className="py-md px-md text-right font-mono tabular-nums text-on-surface-secondary whitespace-nowrap">
                      ${row.inputPricePer1M.toFixed(2)} · ${row.outputPricePer1M.toFixed(2)}
                    </td>
                    <td className="py-md px-md text-right font-mono tabular-nums text-on-surface-secondary">
                      {row.avgLatencyMs}ms
                    </td>
                    <td className="py-md pl-md text-right font-mono font-semibold tabular-nums text-on-surface">
                      {formatUsd(rowCost)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
