import { useEffect, useMemo, useRef, useState } from "react";
import {
  DAILY_SPEND_SERIES,
  INITIAL_AI_ERRORS,
  INITIAL_AI_JOBS,
  INITIAL_AUDIT_LOG,
  INITIAL_OPERATOR_ROLES,
  INITIAL_QUOTA_POLICIES,
  MODEL_USAGE_BY_TIMEFRAME,
} from "../../data/mockAdminConsole";
import { useAppStore } from "../../store/useAppStore";
import type {
  AdminAuditEntry,
  AdminTab,
  AdminTimeframe,
  AiErrorRecord,
  AiJobRecord,
  AiJobStatus,
  OperatorRolePolicy,
  PermissionKey,
  QuotaPolicy,
} from "../../types/admin";

import {
  normalizeSpendSeries,
  computeRowCost,
  parseWholeNumber,
  selectVisibleJob,
  applyJobAction,
  copyTrace,
} from "./adminUtils";

export function useAdminConsole() {
  const { coachOpen, setCoachOpen, sendCoachQuestion } = useAppStore();

  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [timeframe, setTimeframe] = useState<AdminTimeframe>("24h");
  const [monthlyBudgetUsd, setMonthlyBudgetUsd] = useState<number>(600);
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState("600");

  // Provider routing state
  const [primaryProvider, setPrimaryProvider] = useState<"OpenAI (gpt-4o)" | "Gemini Fallback">(
    "OpenAI (gpt-4o)",
  );
  const [batchPaused, setBatchPaused] = useState(false);

  // Jobs state
  const [jobs, setJobs] = useState<AiJobRecord[]>(INITIAL_AI_JOBS);
  const [jobFilter, setJobFilter] = useState<"all" | AiJobStatus>("all");
  const [jobSearch, setJobSearch] = useState("");
  const [selectedJobId, setSelectedJobId] = useState<string>(INITIAL_AI_JOBS[2].id);

  // Quotas state
  const [quotas, setQuotas] = useState<QuotaPolicy[]>(INITIAL_QUOTA_POLICIES);
  const [editingQuotaId, setEditingQuotaId] = useState<string | null>(null);
  const [quotaLimitDraft, setQuotaLimitDraft] = useState<string>("");

  // Errors state
  const [errors, setErrors] = useState<AiErrorRecord[]>(INITIAL_AI_ERRORS);
  const [errorCategoryFilter, setErrorCategoryFilter] = useState<string>("all");
  const [copiedErrorId, setCopiedErrorId] = useState<string | null>(null);

  // RBAC & Audit state
  const [activeOperatorRoleId, setActiveOperatorRoleId] = useState<string>("role-super-admin");
  const [roles, setRoles] = useState<OperatorRolePolicy[]>(INITIAL_OPERATOR_ROLES);
  const [auditLog, setAuditLog] = useState<AdminAuditEntry[]>(INITIAL_AUDIT_LOG);
  const [actionBanner, setActionBanner] = useState<string | null>(null);

  const activeOperator = useMemo(
    () => roles.find((r) => r.id === activeOperatorRoleId) ?? roles[0],
    [roles, activeOperatorRoleId],
  );

  const canViewLedger = activeOperator.permissions.view_token_ledger;
  const canManageQuotas = activeOperator.permissions.manage_quotas;
  const canOperateJobs = activeOperator.permissions.retry_cancel_jobs;
  const canTriageErrors = activeOperator.permissions.triage_ai_errors;
  const canToggleRouting = activeOperator.permissions.toggle_provider_routing;
  const canEditRbac = activeOperator.permissions.edit_rbac_policies;

  const usageRows = MODEL_USAGE_BY_TIMEFRAME[timeframe];

  const totals = useMemo(() => {
    let inputTokens = 0;
    let outputTokens = 0;
    let totalCost = 0;
    let openAiCost = 0;
    let totalRequests = 0;

    for (const row of usageRows) {
      const rowCost = computeRowCost(
        row.inputTokens,
        row.outputTokens,
        row.inputPricePer1M,
        row.outputPricePer1M,
      );
      inputTokens += row.inputTokens;
      outputTokens += row.outputTokens;
      totalCost += rowCost;
      totalRequests += row.requests;
      if (row.provider === "OpenAI") {
        openAiCost += rowCost;
      }
    }

    const projectedMonthly =
      timeframe === "24h" ? totalCost * 30 : timeframe === "7d" ? (totalCost / 7) * 30 : totalCost;

    return {
      inputTokens,
      outputTokens,
      totalTokens: inputTokens + outputTokens,
      totalCost,
      openAiCost,
      projectedMonthly,
      totalRequests,
    };
  }, [usageRows, timeframe]);

  const spendSeries = normalizeSpendSeries(DAILY_SPEND_SERIES[timeframe], totals);
  const maxSeriesCost = Math.max(...spendSeries.map((p) => p.costUsd), 1);

  const appendAudit = (action: string, target: string) => {
    const now = new Date();
    const ts = now.toTimeString().slice(0, 8);
    setAuditLog((prev) => [
      {
        id: crypto.randomUUID(),
        timestamp: ts,
        actor: `${activeOperator.roleName} (Session)`,
        action,
        target,
      },
      ...prev.slice(0, 14),
    ]);
    setActionBanner(`Demo only: ${action}`);
  };

  const handleRetryJob = (job: AiJobRecord) => {
    if (!canOperateJobs) {
      setActionBanner(`Permission denied: ${activeOperator.roleName} cannot retry AI jobs.`);
      return;
    }
    if (job.status !== "failed") return;
    setJobs((prev) =>
      prev.map((item) => (item.id === job.id ? applyJobAction(item, "retry") : item)),
    );
    appendAudit(`Queued demo retry for AI job ${job.id} (${job.endpoint})`, `Job · ${job.id}`);
  };

  const handleCancelJob = (job: AiJobRecord) => {
    if (!canOperateJobs) {
      setActionBanner(`Permission denied: ${activeOperator.roleName} cannot cancel AI jobs.`);
      return;
    }
    if (job.status !== "queued" && job.status !== "running") return;
    setJobs((prev) =>
      prev.map((item) => (item.id === job.id ? applyJobAction(item, "cancel") : item)),
    );
    appendAudit(`Cancelled AI job ${job.id}`, `Job · ${job.id}`);
  };

  const handleSaveQuota = (policyId: string) => {
    if (!canManageQuotas) {
      setActionBanner(`Permission denied: ${activeOperator.roleName} cannot modify quotas.`);
      return;
    }
    const parsed = parseWholeNumber(quotaLimitDraft);
    if (parsed === null) {
      setActionBanner("Enter a positive whole-number quota limit.");
      return;
    }
    setQuotas((prev) => prev.map((q) => (q.id === policyId ? { ...q, limit: parsed } : q)));
    setEditingQuotaId(null);
    appendAudit(`Updated quota limit to ${parsed}`, `Quota · ${policyId}`);
  };

  const handleToggleEnforcement = (policy: QuotaPolicy) => {
    if (!canManageQuotas) {
      setActionBanner(`Permission denied: ${activeOperator.roleName} cannot modify quotas.`);
      return;
    }
    const nextMode = policy.enforcement === "Hard Stop" ? "Soft Throttle" : "Hard Stop";
    setQuotas((prev) =>
      prev.map((q) => (q.id === policy.id ? { ...q, enforcement: nextMode } : q)),
    );
    appendAudit(
      `Switched ${policy.tier} (${policy.feature}) to ${nextMode}`,
      `Quota · ${policy.id}`,
    );
  };

  const handleResetQuotaUsage = (policy: QuotaPolicy) => {
    if (!canManageQuotas) {
      setActionBanner(`Permission denied: ${activeOperator.roleName} cannot reset usage.`);
      return;
    }
    setQuotas((prev) => prev.map((q) => (q.id === policy.id ? { ...q, used: 0 } : q)));
    appendAudit(`Reset current usage counter for ${policy.tier}`, `Quota · ${policy.id}`);
  };

  const handleUpdateErrorStatus = (err: AiErrorRecord, status: AiErrorRecord["status"]) => {
    if (!canTriageErrors) {
      setActionBanner(`Permission denied: ${activeOperator.roleName} cannot triage errors.`);
      return;
    }
    setErrors((prev) => prev.map((item) => (item.id === err.id ? { ...item, status } : item)));
    appendAudit(`Marked ${err.code} as ${status}`, `Incident · ${err.id}`);
  };

  const copyTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (copyTimeout.current) clearTimeout(copyTimeout.current);
    },
    [],
  );

  const handleCopyErrorTrace = async (err: AiErrorRecord) => {
    const copied = await copyTrace(err, navigator.clipboard);
    if (!copied) {
      setActionBanner("Could not copy the trace. Clipboard access is unavailable or was denied.");
      return;
    }
    if (copyTimeout.current) clearTimeout(copyTimeout.current);
    setCopiedErrorId(err.id);
    copyTimeout.current = setTimeout(() => setCopiedErrorId(null), 2000);
  };

  const handleInspectRelatedJob = (id: string) => {
    setJobFilter("all");
    setJobSearch("");
    setSelectedJobId(id);
    setActiveTab("jobs");
  };

  const handleTogglePermission = (roleId: string, perm: PermissionKey) => {
    if (!canEditRbac) {
      setActionBanner(`Permission denied: ${activeOperator.roleName} cannot edit RBAC policies.`);
      return;
    }
    if (roleId === "role-super-admin" && perm === "edit_rbac_policies") {
      setActionBanner("Guardrail: Super Admin must retain edit_rbac_policies.");
      return;
    }
    setRoles((prev) =>
      prev.map((role) =>
        role.id === roleId
          ? {
              ...role,
              permissions: {
                ...role.permissions,
                [perm]: !role.permissions[perm],
              },
            }
          : role,
      ),
    );
    appendAudit(`Toggled ${perm} on ${roleId}`, `RBAC · ${roleId}`);
  };

  const filteredJobs = jobs.filter((job) => {
    const matchStatus = jobFilter === "all" || job.status === jobFilter;
    const q = jobSearch.trim().toLowerCase();
    const matchSearch =
      !q ||
      job.id.toLowerCase().includes(q) ||
      job.learnerEmail.toLowerCase().includes(q) ||
      job.endpoint.toLowerCase().includes(q) ||
      job.model.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  const selectedJob = selectVisibleJob(filteredJobs, selectedJobId);

  const filteredErrors = errors.filter(
    (err) => errorCategoryFilter === "all" || err.category === errorCategoryFilter,
  );

  const openErrorCount = errors.filter((e) => e.status === "open").length;
  const failedJobCount = jobs.filter((j) => j.status === "failed").length;
  const budgetUtilizationPct = Math.min(
    100,
    Math.round((totals.projectedMonthly / Math.max(1, monthlyBudgetUsd)) * 100),
  );

  return {
    canViewLedger,
    canOperateJobs,
    canTriageErrors,
    handleInspectRelatedJob,
    coachOpen,
    setCoachOpen,
    sendCoachQuestion,
    activeTab,
    setActiveTab,
    timeframe,
    setTimeframe,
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
    jobs,
    jobFilter,
    setJobFilter,
    jobSearch,
    setJobSearch,
    setSelectedJobId,
    quotas,
    editingQuotaId,
    setEditingQuotaId,
    quotaLimitDraft,
    setQuotaLimitDraft,
    errors,
    errorCategoryFilter,
    setErrorCategoryFilter,
    copiedErrorId,
    activeOperatorRoleId,
    setActiveOperatorRoleId,
    roles,
    auditLog,
    actionBanner,
    setActionBanner,
    activeOperator,
    canManageQuotas,
    canToggleRouting,
    canEditRbac,
    usageRows,
    spendSeries,
    totals,
    maxSeriesCost,
    appendAudit,
    handleRetryJob,
    handleCancelJob,
    handleSaveQuota,
    handleToggleEnforcement,
    handleResetQuotaUsage,
    handleUpdateErrorStatus,
    handleCopyErrorTrace,
    handleTogglePermission,
    filteredJobs,
    selectedJob,
    filteredErrors,
    openErrorCount,
    failedJobCount,
    budgetUtilizationPct,
  };
}

export type AdminConsoleState = ReturnType<typeof useAdminConsole>;
