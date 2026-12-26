import i18n, { tr } from "../i18n";
import { clearVolatileRecovery } from "./recoveryStorage";
let protectedRequests = new AbortController();
export function startSessionRequests() {
  protectedRequests = new AbortController();
}
export function sessionSignal() {
  return protectedRequests.signal;
}
export function stopSessionRequests() {
  protectedRequests.abort();
  clearVolatileRecovery();
}
export interface ApiProblem {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  code?: string;
  traceId?: string;
  action?: string;
  retryable?: boolean;
  fieldErrors?: Array<{ field: string; code: string; message: string }>;
}
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public problem: ApiProblem = {},
    public retryAfterSeconds?: number,
  ) {
    super(message);
  }
}
export class NetworkError extends Error {
  readonly kind: "OFFLINE" | "TIMEOUT" | "NETWORK";
  constructor(
    cause: unknown,
    public requestId: string,
    public unknownOutcome: boolean,
  ) {
    const kind =
      cause instanceof DOMException && cause.name === "TimeoutError"
        ? "TIMEOUT"
        : typeof navigator !== "undefined" && navigator.onLine === false
          ? "OFFLINE"
          : "NETWORK";
    super(
      `${kind === "OFFLINE" ? "You are offline" : kind === "TIMEOUT" ? "The request timed out" : "The connection could not be confirmed"}. ${unknownOutcome ? "Check the saved state before retrying this change." : "Check your connection and retry this read."} Reference: ${requestId}`,
      { cause },
    );
    this.kind = kind;
  }
}
const safeReference = (value: unknown) =>
  typeof value === "string" && /^[a-zA-Z0-9._-]{1,128}$/.test(value) ? value : undefined;
function retryAfter(value: string | null) {
  if (value === null) return undefined;
  const seconds = /^\d+(\.\d+)?$/.test(value)
    ? Number(value)
    : (Date.parse(value) - Date.now()) / 1000;
  return Number.isFinite(seconds) && seconds >= 0 && seconds <= 3600
    ? Math.ceil(seconds)
    : undefined;
}
async function readResponse<T>(response: Response, recovery: string): Promise<T> {
  let data: unknown;
  try {
    data = response.status === 204 ? undefined : await response.json();
  } catch {
    if (response.ok) throw new Error(`The response could not be read. ${recovery}`);
  }
  if (!response.ok) {
    if (response.status === 401 && typeof window !== "undefined")
      window.dispatchEvent(new Event("bandup:session-expired"));
    const raw = data && typeof data === "object" ? (data as ApiProblem) : {};
    const problem = {
      ...raw,
      traceId: safeReference(raw.traceId) ?? safeReference(response.headers.get("X-Request-ID")),
    };
    const vi = i18n.language === "vi";
    const detail =
      vi &&
      problem.code &&
      [
        "AUTH_REQUIRED",
        "ACCESS_DENIED",
        "VALIDATION_FAILED",
        "PROFILE_REVISION_CONFLICT",
        "RATE_LIMITED",
      ].includes(problem.code)
        ? tr(problem.code)
        : typeof problem.detail === "string"
          ? problem.detail
          : recovery;
    const fields = Array.isArray(problem.fieldErrors)
      ? problem.fieldErrors
          .slice(0, 5)
          .filter((e) => typeof e?.field === "string" && typeof e?.message === "string")
          .map((e) => `${e.field}: ${e.message}`)
      : [];
    const wait = retryAfter(response.headers.get("Retry-After"));
    throw new ApiError(
      response.status,
      [
        detail,
        ...fields,
        ...(wait ? [vi ? `Thử lại sau ${wait} giây.` : `Try again in ${wait} seconds.`] : []),
        ...(problem.traceId
          ? [vi ? `Mã tham chiếu: ${problem.traceId}` : `Reference: ${problem.traceId}`]
          : []),
      ].join(" "),
      problem,
      wait,
    );
  }
  return data as T;
}
export function pause(milliseconds: number, signal: AbortSignal) {
  signal.throwIfAborted();
  return new Promise<void>((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", abort);
      resolve();
    }, milliseconds);
    signal.addEventListener("abort", abort, { once: true });
  });
}
// Two concurrent first reads can each set a different CSRF cookie. Wait only
// for response headers so each caller still gets its own token and abort signal.
let csrfReady = Promise.resolve();
function fetchCsrf(init: RequestInit) {
  const response = csrfReady.then(() => {
    init.signal?.throwIfAborted();
    return fetch("/api/v1/auth/csrf", init);
  });
  csrfReady = response.then(
    () => undefined,
    () => undefined,
  );
  return response;
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!path.startsWith("/") || path.startsWith("//"))
    throw new Error("Use an application API path.");
  const requestId = crypto.randomUUID();
  const ownerSignal =
    path === "/auth/session"
      ? init.signal
      : init.signal
        ? AbortSignal.any([init.signal, protectedRequests.signal])
        : protectedRequests.signal;
  const signal = ownerSignal
    ? AbortSignal.any([ownerSignal, AbortSignal.timeout(15000)])
    : AbortSignal.timeout(15000);
  const method = init.method ?? "GET",
    read = ["GET", "HEAD", "OPTIONS"].includes(method.toUpperCase());
  const headers = new Headers(init.headers);
  headers.set("X-Request-ID", requestId);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const recovery = read
    ? "Unable to load the requested data. Check your connection and retry the read."
    : "Unable to confirm this change. Check its current state before retrying.";
  try {
    if (!read) {
      const response = await fetchCsrf({
        credentials: "same-origin",
        cache: "no-store",
        signal,
        headers: { "X-Request-ID": requestId },
      });
      const csrf = await readResponse<{ token: string; headerName: string }>(
        response,
        "Refresh the page or sign in again before submitting this change.",
      );
      if (
        typeof csrf.token !== "string" ||
        !csrf.token ||
        typeof csrf.headerName !== "string" ||
        !/^[-a-zA-Z0-9]+$/.test(csrf.headerName)
      )
        throw new Error(
          "The security response could not be confirmed. Refresh before submitting this change.",
        );
      headers.set(csrf.headerName, csrf.token);
    }
    for (let attempt = 0; ; attempt++) {
      signal.throwIfAborted();
      const options: RequestInit = {
        ...init,
        signal,
        headers,
        credentials: "same-origin",
        cache: read ? "no-store" : init.cache,
      };
      const response =
        path === "/auth/csrf" && method === "GET"
          ? await fetchCsrf(options)
          : await fetch(`/api/v1${path}`, options);
      const wait = retryAfter(response.headers.get("Retry-After"));
      // One transient read retry; long server waits stay visible instead of retrying early.
      if (
        read &&
        attempt === 0 &&
        [429, 503, 504].includes(response.status) &&
        (response.headers.get("Retry-After") === null || (wait !== undefined && wait <= 2))
      ) {
        await response.body?.cancel();
        await pause(wait === undefined ? 400 : wait * 1000, signal);
        continue;
      }
      return await readResponse<T>(response, recovery);
    }
  } catch (error) {
    if (ownerSignal?.aborted) throw ownerSignal.reason;
    if (
      signal.aborted &&
      signal.reason instanceof DOMException &&
      signal.reason.name === "TimeoutError"
    )
      throw new NetworkError(signal.reason, requestId, !read);
    if (
      error instanceof TypeError ||
      (error instanceof DOMException && error.name === "TimeoutError")
    )
      throw new NetworkError(error, requestId, !read);
    throw error;
  }
}
export async function logoutSession() {
  const csrf = await api<{ token: string; headerName: string }>("/auth/csrf");
  const form = document.createElement("form");
  form.method = "POST";
  form.action = "/api/v1/auth/logout";
  const input = document.createElement("input");
  input.type = "hidden";
  input.name = "_csrf";
  input.value = csrf.token;
  form.append(input);
  document.body.append(form);
  stopSessionRequests();
  window.dispatchEvent(new Event("bandup:session-expired"));
  form.submit();
}
