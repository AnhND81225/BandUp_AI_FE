import type { AiJobStatus, AiErrorRecord, AiJobRecord, DailyCostPoint } from "../../types/admin";

export function formatCompactTokens(tokens: number): string {
  if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(2)}M`;
  if (tokens >= 1_000) return `${(tokens / 1_000).toFixed(1)}K`;
  return String(tokens);
}

export function formatUsd(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export function computeRowCost(
  inputTokens: number,
  outputTokens: number,
  inPrice: number,
  outPrice: number,
): number {
  return (inputTokens / 1_000_000) * inPrice + (outputTokens / 1_000_000) * outPrice;
}

export const JOB_STATUS_STYLES: Record<AiJobStatus, { label: string; cls: string }> = {
  completed: { label: "Completed", cls: "text-on-success-container bg-success-container" },
  running: { label: "Running", cls: "text-on-primary-container bg-primary-container" },
  queued: { label: "Queued", cls: "text-on-ai-container bg-ai-container" },
  failed: { label: "Failed", cls: "text-on-error-container bg-error-container" },
  cancelled: { label: "Cancelled", cls: "text-on-surface-secondary bg-surface-subtle" },
};

export const ERROR_STATUS_STYLES: Record<AiErrorRecord["status"], { label: string; cls: string }> =
  {
    open: { label: "Open", cls: "text-on-error-container bg-error-container" },
    acknowledged: { label: "Acknowledged", cls: "text-on-warning-container bg-warning-container" },
    resolved: { label: "Resolved", cls: "text-on-success-container bg-success-container" },
  };

export function parseWholeNumber(value: string, minimum = 1): number | null {
  if (!value.trim()) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= minimum ? parsed : null;
}

export function selectVisibleJob(jobs: AiJobRecord[], selectedId: string) {
  return jobs.find((job) => job.id === selectedId) ?? jobs[0] ?? null;
}

export function applyJobAction(job: AiJobRecord, action: "retry" | "cancel") {
  if (action === "retry" && job.status === "failed") {
    return { ...job, status: "queued" as const, errorDetail: undefined };
  }
  if (action === "cancel" && (job.status === "queued" || job.status === "running")) {
    return { ...job, status: "cancelled" as const };
  }
  return job;
}

export async function copyTrace(
  value: unknown,
  clipboard?: Pick<Clipboard, "writeText">,
): Promise<boolean> {
  if (!clipboard) return false;
  try {
    await clipboard.writeText(JSON.stringify(value, null, 2));
    return true;
  } catch {
    return false;
  }
}

// Preserve the sample trend shape while keeping its sums consistent with the ledger.
export function normalizeSpendSeries(
  series: DailyCostPoint[],
  totals: { inputTokens: number; outputTokens: number; totalCost: number },
) {
  const input = series.reduce((sum, point) => sum + point.inputTokensK, 0);
  const output = series.reduce((sum, point) => sum + point.outputTokensK, 0);
  const cost = series.reduce((sum, point) => sum + point.costUsd, 0);
  return series.map((point) => ({
    ...point,
    inputTokensK: input ? ((point.inputTokensK / input) * totals.inputTokens) / 1000 : 0,
    outputTokensK: output ? ((point.outputTokensK / output) * totals.outputTokens) / 1000 : 0,
    costUsd: cost ? (point.costUsd / cost) * totals.totalCost : 0,
  }));
}
