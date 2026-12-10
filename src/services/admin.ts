import { api } from "./api";

export interface AdminPermissions {
  roles: string[];
  permissions: string[];
}
export async function loadAdminPermissions(signal?: AbortSignal): Promise<AdminPermissions> {
  const snapshot = await api<AdminPermissions>("/admin/me/permissions", { signal });
  if (
    !Array.isArray(snapshot.roles) ||
    !Array.isArray(snapshot.permissions) ||
    !snapshot.roles.every((role) => typeof role === "string") ||
    !snapshot.permissions.every((grant) => typeof grant === "string") ||
    !snapshot.permissions.includes("admin:access")
  )
    throw new Error("Admin access could not be verified. Retry or contact your administrator.");
  return snapshot;
}

export interface UsageSummary {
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
export interface UsageDay {
  day: string;
  requests: number;
  inputTokens: number;
  outputTokens: number;
  unknownUsageRequests: number;
  estimatedCostUsd: number | null;
}

export async function loadAdminUsage(from: Date, to: Date, signal?: AbortSignal) {
  const query = new URLSearchParams({ from: from.toISOString(), to: to.toISOString() });
  const [summary, days] = await Promise.all([
    api<UsageSummary>(`/admin/ai/usage/summary?${query}`, { signal }),
    api<UsageDay[]>(`/admin/ai/usage/timeseries?${query}`, { signal }),
  ]);
  const count = (value: unknown) =>
    typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
  const measurement = (value: unknown) =>
    value === null || (typeof value === "number" && Number.isFinite(value) && value >= 0);
  if (
    !summary ||
    ![
      summary.requests,
      summary.inputTokens,
      summary.outputTokens,
      summary.audioRequests,
      summary.unknownAudioRequests,
      summary.unknownUsageRequests,
      summary.simulatedRequests,
      summary.unknownCostRequests,
    ].every(count) ||
    ![summary.audioSeconds, summary.estimatedCostUsd, summary.p95LatencyMs].every(measurement) ||
    !Number.isFinite(Date.parse(summary.asOf)) ||
    !Array.isArray(days) ||
    days.length > 32 ||
    !days.every(
      (row, index) =>
        row &&
        /^\d{4}-\d{2}-\d{2}$/.test(row.day) &&
        Number.isFinite(Date.parse(row.day)) &&
        new Date(row.day).toISOString().slice(0, 10) === row.day &&
        (index === 0 || row.day > days[index - 1].day) &&
        row.day >= from.toISOString().slice(0, 10) &&
        row.day <= to.toISOString().slice(0, 10) &&
        [row.requests, row.inputTokens, row.outputTokens, row.unknownUsageRequests].every(count) &&
        measurement(row.estimatedCostUsd),
    )
  )
    throw new Error("Usage data could not be verified. Refresh before interpreting the charts.");
  return { summary, days };
}
