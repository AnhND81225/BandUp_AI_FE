import { AppShell } from "../../components/layout/AppShell";
import { useAdminConsole } from "./useAdminConsole";
import type { AdminTab, AdminTimeframe } from "../../types/admin";
import { formatCompactTokens, formatUsd } from "./adminUtils";
import { AdminOverview } from "./AdminOverview";
import { AdminJobs } from "./AdminJobs";
import { AdminQuotas } from "./AdminQuotas";
import { AdminErrors } from "./AdminErrors";
import { AdminPermissions } from "./AdminPermissions";

export function AdminConsoleView() {
  const state = useAdminConsole();
  const {
    canViewLedger,
    coachOpen,
    setCoachOpen,
    sendCoachQuestion,
    activeTab,
    setActiveTab,
    timeframe,
    setTimeframe,
    monthlyBudgetUsd,
    primaryProvider,
    batchPaused,
    activeOperatorRoleId,
    setActiveOperatorRoleId,
    roles,
    actionBanner,
    setActionBanner,
    activeOperator,
    totals,
    openErrorCount,
    failedJobCount,
  } = state;
  return (
    <AppShell
      coachContext="Admin Console"
      coachInsightTitle="Token & cost optimization"
      coachInsightBody="This console uses sample operations data. Review request volume, prompt size and output length before choosing quotas or routing. AI Ops provides general advice, not a live billing analysis."
      coachPlaceholder="e.g., How to reduce gpt-4o output tokens?"
      coachInputLabel="Ask AI Ops Advisor"
      coachQuickActions={[
        {
          label: "Suggest optimal TPM & daily quotas",
          icon: "tune",
          onClick: () =>
            sendCoachQuestion(
              "Admin Console",
              "Recommend safe daily Writing Check quotas and TPM limits for Free vs Pro IELTS learners to avoid OpenAI 429 errors.",
            ),
        },
        {
          label: "Summarize open 429 & schema errors",
          icon: "bug_report",
          onClick: () =>
            sendCoachQuestion(
              "Admin Console",
              "How should BandUp handle OpenAI 429 rate limits and JSON schema validation errors during Writing Task 2 evaluations?",
            ),
        },
      ]}
    >
      {/* Top Page Header */}
      <section className="flex flex-col gap-lg">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-md">
          <div className="flex flex-col gap-xs">
            <div className="flex flex-wrap items-center gap-sm font-label text-label-sm text-on-surface-secondary">
              <span className="text-primary">Operations</span>
              <span aria-hidden="true">/</span>
              <span>AI Governance &amp; Billing</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Demo Role: {activeOperator.roleName}</span>
            </div>
            <h1 className="font-headline text-headline-lg text-on-surface text-balance">
              Admin Console
            </h1>
            <p className="font-body text-body-md text-on-surface-secondary text-pretty max-w-prose">
              Monitor input/output token volume, OpenAI &amp; Gemini spend, AI job queues, learner
              quotas, incident logs, and operator permissions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-sm shrink-0">
            <div className="flex items-center gap-xs">
              <label
                htmlFor="simulate-role"
                className="font-label text-label-sm text-on-surface-secondary whitespace-nowrap"
              >
                Simulate role:
              </label>
              <select
                id="simulate-role"
                value={activeOperatorRoleId}
                onChange={(e) => {
                  setActiveOperatorRoleId(e.target.value);
                  setActionBanner(null);
                  state.setEditingBudget(false);
                  state.setEditingQuotaId(null);
                }}
                className="rounded border border-border bg-surface px-md py-sm font-label text-label-md text-on-surface focus:border-primary focus:outline-none"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.roleName}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setCoachOpen(!coachOpen)}
              aria-expanded={coachOpen}
              className="hidden lg:inline-flex items-center gap-sm px-lg py-sm rounded bg-ai-container text-on-ai-container font-label text-label-lg hover:opacity-90 shrink-0 whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                auto_awesome
              </span>
              <span>AI Ops</span>
            </button>
          </div>
        </div>

        <aside
          aria-label="Admin demo notice"
          className="p-md rounded-md border border-border bg-warning-container text-on-warning-container text-body-sm"
        >
          <strong>Demo workspace.</strong> All metrics, prices, jobs and operator roles are sample
          data. Edits reset when you leave or reload. No real billing, provider routing, quotas or
          server permissions are changed. This role selector is a preview, not authentication.
        </aside>

        {/* Action Feedback Banner */}
        {actionBanner ? (
          <div
            role="status"
            aria-live="polite"
            className="p-md rounded-md bg-primary-container border border-border flex items-center justify-between gap-md"
          >
            <span className="font-body text-body-sm text-on-primary-container">{actionBanner}</span>
            <button
              type="button"
              onClick={() => setActionBanner(null)}
              className="font-label text-label-sm text-on-primary-container hover:underline shrink-0 whitespace-nowrap"
            >
              Dismiss
            </button>
          </div>
        ) : null}

        {/* Workspace Navigation Tabs + Timeframe Filter */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-md">
          <div
            role="tablist"
            aria-label="Admin Console sections"
            onKeyDown={(event) => {
              if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
              const tabs = Array.from(
                event.currentTarget.querySelectorAll<HTMLButtonElement>('button[role="tab"]'),
              );
              const index = tabs.indexOf(document.activeElement as HTMLButtonElement);
              const next =
                event.key === "Home"
                  ? 0
                  : event.key === "End"
                    ? tabs.length - 1
                    : (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
              event.preventDefault();
              tabs[next]?.focus();
              tabs[next]?.click();
            }}
            className="flex flex-wrap items-center gap-xs p-xs rounded-md bg-surface border border-border w-fit"
          >
            {(
              [
                { id: "overview", label: "Tokens & OpenAI Cost" },
                { id: "jobs", label: `AI Jobs (${failedJobCount} failed)` },
                { id: "quotas", label: "Quotas & Limits" },
                { id: "errors", label: `Errors (${openErrorCount} open)` },
                { id: "permissions", label: "Permissions & RBAC" },
              ] as Array<{ id: AdminTab; label: string }>
            ).map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  id={`admin-tab-${tab.id}`}
                  aria-controls="admin-panel"
                  tabIndex={selected ? 0 : -1}
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-md py-sm rounded-sm font-label text-label-md whitespace-nowrap shrink-0 ${
                    selected
                      ? "bg-primary-container text-on-primary-container"
                      : "text-on-surface-secondary hover:text-on-surface"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label="Metrics timeframe"
            className="inline-flex items-center gap-xs p-xs rounded-md bg-surface border border-border w-fit shrink-0"
          >
            {(["24h", "7d", "30d"] as AdminTimeframe[]).map((tf) => {
              const active = timeframe === tf;
              return (
                <button
                  key={tf}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTimeframe(tf)}
                  className={`px-md py-xs rounded-sm font-label text-label-md tabular-nums whitespace-nowrap shrink-0 ${
                    active
                      ? "bg-primary text-on-primary"
                      : "text-on-surface-secondary hover:text-on-surface"
                  }`}
                >
                  {tf}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Top 4 KPI Summary Cards (Always visible across tabs for operational context) */}
      {canViewLedger ? (
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-md">
          <article className="min-w-0 bg-surface border border-border rounded-lg p-lg shadow-sm flex flex-col gap-xs">
            <span className="font-label text-label-sm text-on-surface-secondary">
              Input Tokens ({timeframe})
            </span>
            <div className="flex items-baseline justify-between gap-sm">
              <span className="font-mono font-semibold text-headline-md text-on-surface tabular-nums">
                {formatCompactTokens(totals.inputTokens)}
              </span>
              <span className="font-label text-label-sm text-primary tabular-nums">
                {Math.round((totals.inputTokens / Math.max(1, totals.totalTokens)) * 100)}% of total
              </span>
            </div>
            <span className="font-body text-body-sm text-on-surface-secondary tabular-nums">
              {totals.totalRequests.toLocaleString()} total AI requests
            </span>
          </article>

          <article className="min-w-0 bg-surface border border-border rounded-lg p-lg shadow-sm flex flex-col gap-xs">
            <span className="font-label text-label-sm text-on-surface-secondary">
              Output Tokens ({timeframe})
            </span>
            <div className="flex items-baseline justify-between gap-sm">
              <span className="font-mono font-semibold text-headline-md text-on-surface tabular-nums">
                {formatCompactTokens(totals.outputTokens)}
              </span>
              <span className="font-label text-label-sm text-on-ai-container tabular-nums">
                {Math.round((totals.outputTokens / Math.max(1, totals.totalTokens)) * 100)}% of
                total
              </span>
            </div>
            <span className="font-body text-body-sm text-on-surface-secondary tabular-nums">
              Avg {Math.round(totals.outputTokens / Math.max(1, totals.totalRequests))} out tok/req
            </span>
          </article>

          <article className="min-w-0 bg-surface border border-border rounded-lg p-lg shadow-sm flex flex-col gap-xs">
            <span className="font-label text-label-sm text-on-surface-secondary">
              OpenAI Spend ({timeframe})
            </span>
            <div className="flex items-baseline justify-between gap-sm">
              <span className="font-mono font-semibold text-headline-md text-on-surface tabular-nums">
                {formatUsd(totals.openAiCost)}
              </span>
              <span className="font-label text-label-sm text-on-surface-secondary tabular-nums">
                All LLMs: {formatUsd(totals.totalCost)}
              </span>
            </div>
            <span className="font-body text-body-sm text-on-surface-secondary tabular-nums">
              Proj. {formatUsd(totals.projectedMonthly)} / {formatUsd(monthlyBudgetUsd)} cap
            </span>
          </article>

          <article className="min-w-0 bg-surface border border-border rounded-lg p-lg shadow-sm flex flex-col gap-xs">
            <span className="font-label text-label-sm text-on-surface-secondary">
              Queue &amp; Incident Health
            </span>
            <div className="flex items-baseline justify-between gap-sm">
              <span
                className={`font-mono font-semibold text-headline-md tabular-nums ${
                  failedJobCount > 0 || openErrorCount > 0
                    ? "text-on-warning-container"
                    : "text-on-success-container"
                }`}
              >
                {failedJobCount + openErrorCount}
              </span>
              <span className="font-label text-label-sm text-on-surface-secondary tabular-nums">
                {failedJobCount} failed jobs · {openErrorCount} open errors
              </span>
            </div>
            <span className="font-body text-body-sm text-on-surface-secondary truncate">
              Route: {primaryProvider} {batchPaused ? "· Batch Paused" : ""}
            </span>
          </article>
        </section>
      ) : null}

      <section
        id="admin-panel"
        role="tabpanel"
        aria-labelledby={`admin-tab-${activeTab}`}
        tabIndex={0}
        className="min-w-0"
      >
        {/* TAB 1: Tokens & OpenAI Cost */}
        {activeTab === "overview" ? (
          canViewLedger ? (
            <AdminOverview state={state} />
          ) : (
            <p role="status" className="p-lg rounded border border-border bg-surface">
              Token ledger access is disabled for this demo role.
            </p>
          )
        ) : null}

        {/* TAB 2: AI Jobs */}
        {activeTab === "jobs" ? <AdminJobs state={state} /> : null}

        {/* TAB 3: Quotas & Limits */}
        {activeTab === "quotas" ? <AdminQuotas state={state} /> : null}

        {/* TAB 4: Errors & Incident Triage */}
        {activeTab === "errors" ? <AdminErrors state={state} /> : null}

        {/* TAB 5: Permissions & RBAC */}
        {activeTab === "permissions" ? <AdminPermissions state={state} /> : null}
      </section>
    </AppShell>
  );
}
