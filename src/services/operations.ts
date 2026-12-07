import { api, ApiError, sessionSignal } from "./api";
export interface Incident {
  id: string;
  service: string;
  version: number;
  errorCode: string;
  severity: string;
  state: "OPEN" | "ACKNOWLEDGED" | "RESOLVED";
  occurrences: number;
  lastSeen: string;
}
export interface PrivacyRequest {
  id: string;
  kind: "EXPORT" | "DELETE";
  state: string;
  version: number;
  createdAt: string;
  errorCode?: string;
  steps?: { service: string; state: string; evidenceRef?: string }[];
}
export const incidents = (cursor?: string, signal?: AbortSignal) =>
  api<{ items: Incident[]; nextCursor: string | null }>(
    `/admin/incidents${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""}`,
    {
      signal,
    },
  );
export const incidentAction = (
  row: Incident,
  action: "acknowledge" | "resolve",
  reason: string,
  key: string,
) =>
  api(`/admin/incidents/${encodeURIComponent(row.id)}/${action}`, {
    method: "POST",
    headers: { "Idempotency-Key": key },
    body: JSON.stringify({ expectedVersion: row.version, reason }),
  });
export const privacyRequests = (admin = false, signal?: AbortSignal) =>
  api<PrivacyRequest[]>(admin ? "/admin/privacy/requests" : "/profile/privacy/requests", {
    signal,
  });
export const privacyRequest = (id: string) =>
  api<PrivacyRequest>(`/profile/privacy/requests/${encodeURIComponent(id)}`);
export const requestPrivacy = (kind: PrivacyRequest["kind"], confirmation: string, key: string) =>
  api<PrivacyRequest>("/profile/privacy/requests", {
    method: "POST",
    headers: { "Idempotency-Key": key },
    body: JSON.stringify({ kind, confirmation }),
  });
export const privacyAction = (
  row: PrivacyRequest,
  action: "cancel" | "approve",
  reason: string,
  key: string,
) =>
  api<PrivacyRequest>(
    `/${action === "approve" ? "admin" : "profile"}/privacy/requests/${encodeURIComponent(row.id)}/${action}`,
    {
      method: "POST",
      headers: { "Idempotency-Key": key },
      body: JSON.stringify({ expectedVersion: row.version, reason: reason || undefined }),
    },
  );

export async function downloadLearningData(id: string) {
  const signal = AbortSignal.any([sessionSignal(), AbortSignal.timeout(125000)]);
  const response = await fetch(
    `/api/v1/profile/privacy/requests/${encodeURIComponent(id)}/export`,
    {
      credentials: "same-origin",
      cache: "no-store",
      signal,
      headers: { "X-Request-ID": crypto.randomUUID() },
    },
  );
  if (!response.ok) {
    if (response.status === 401 && typeof window !== "undefined")
      window.dispatchEvent(new Event("bandup:session-expired"));
    let problem;
    try {
      problem = await response.json();
    } catch {
      problem = {};
    }
    throw new ApiError(
      response.status,
      typeof problem.detail === "string"
        ? problem.detail
        : "Export could not be confirmed. Refresh the request before retrying.",
      problem,
    );
  }
  if (!response.headers.get("Content-Type")?.startsWith("application/x-ndjson") || !response.body)
    throw new Error("The export format could not be verified.");
  const reader = response.body.getReader(),
    parts: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      signal.throwIfAborted();
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.length;
      if (size > 21000000) throw new Error("This export requires a controlled large download.");
      parts.push(chunk.value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const part of parts) {
      bytes.set(part, offset);
      offset += part.length;
    }
    const lines = new TextDecoder("utf-8", { fatal: true }).decode(bytes).trimEnd().split("\n");
    const receipt = JSON.parse(lines.at(-1) || "{}");
    if (
      receipt.exportComplete !== true ||
      receipt.requestId !== id ||
      receipt.records !== lines.length - 1
    )
      throw new Error(
        "The export is incomplete. Refresh its saved request and retry the download after recovery.",
      );
    return new Blob([bytes], { type: "application/x-ndjson" });
  } finally {
    await reader.cancel();
    reader.releaseLock();
  }
}
