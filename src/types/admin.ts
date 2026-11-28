export type AdminTimeframe = "24h" | "7d" | "30d";

export type AdminTab = "overview" | "jobs" | "quotas" | "errors" | "permissions";

export type AiJobStatus = "completed" | "running" | "queued" | "failed" | "cancelled";

export interface ModelUsageRow {
  id: string;
  provider: "OpenAI" | "Google Gemini";
  model: string;
  feature: string;
  requests: number;
  inputTokens: number;
  outputTokens: number;
  inputPricePer1M: number;
  outputPricePer1M: number;
  avgLatencyMs: number;
}

export interface DailyCostPoint {
  label: string;
  inputTokensK: number;
  outputTokensK: number;
  costUsd: number;
}

export interface AiJobRecord {
  id: string;
  endpoint: string;
  model: string;
  provider: "OpenAI" | "Google Gemini";
  learnerEmail: string;
  plan: "Free" | "Pro" | "Cohort";
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  latencyMs: number;
  status: AiJobStatus;
  createdAt: string;
  payloadSummary: string;
  errorDetail?: string;
}

export interface QuotaPolicy {
  id: string;
  tier: string;
  feature: string;
  metric: string;
  used: number;
  limit: number;
  unit: string;
  enforcement: "Hard Stop" | "Soft Throttle";
  monthlyTokenCap: number;
}

export interface AiErrorRecord {
  id: string;
  code: string;
  category: "Rate Limit" | "Provider Outage" | "Timeout" | "Schema Validation";
  provider: "OpenAI" | "Google Gemini";
  endpoint: string;
  message: string;
  occurrences: number;
  lastSeen: string;
  status: "open" | "acknowledged" | "resolved";
  relatedJobId: string;
}

export type PermissionKey =
  | "view_token_ledger"
  | "manage_quotas"
  | "retry_cancel_jobs"
  | "triage_ai_errors"
  | "toggle_provider_routing"
  | "edit_rbac_policies";

export interface OperatorRolePolicy {
  id: string;
  roleName: string;
  description: string;
  memberCount: number;
  permissions: Record<PermissionKey, boolean>;
}

export interface AdminAuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
}
