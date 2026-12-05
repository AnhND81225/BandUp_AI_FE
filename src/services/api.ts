let protectedRequests = new AbortController();
export function startSessionRequests() {
  protectedRequests = new AbortController();
}
export function sessionSignal() {
  return protectedRequests.signal;
}
export function stopSessionRequests() {
  protectedRequests.abort();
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
    const problem = data && typeof data === "object" ? (data as ApiProblem) : {};
    const detail = typeof problem.detail === "string" ? problem.detail : recovery;
    const fields = Array.isArray(problem.fieldErrors)
      ? problem.fieldErrors
          .slice(0, 5)
          .filter((e) => typeof e?.field === "string" && typeof e?.message === "string")
          .map((e) => `${e.field}: ${e.message}`)
      : [];
    const rawWait = response.status === 429 ? Number(response.headers.get("Retry-After")) : NaN;
    const wait = Number.isFinite(rawWait) && rawWait > 0 && rawWait <= 3600 ? rawWait : undefined;
    throw new ApiError(
      response.status,
      [detail, ...fields, ...(wait ? [`Try again in ${Math.ceil(wait)} seconds.`] : [])].join(" "),
      problem,
      wait,
    );
  }
  return data as T;
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const signal =
    path === "/auth/session"
      ? init.signal
      : init.signal
        ? AbortSignal.any([init.signal, protectedRequests.signal])
        : protectedRequests.signal;
  const method = init.method ?? "GET";
  const headers = new Headers(init.headers);
  if (init.body) headers.set("Content-Type", "application/json");
  const read = ["GET", "HEAD", "OPTIONS"].includes(method.toUpperCase());
  if (!read) {
    const response = await fetch("/api/v1/auth/csrf", { credentials: "same-origin", signal });
    const csrf = await readResponse<{ token: string; headerName: string }>(
      response,
      "Refresh the page or sign in again before submitting this change.",
    );
    headers.set(csrf.headerName, csrf.token);
  }
  // Native network errors propagate separately; never invent an HTTP status or retry a mutation.
  const response = await fetch(`/api/v1${path}`, {
    ...init,
    signal,
    headers,
    credentials: "same-origin",
  });
  return readResponse<T>(
    response,
    read
      ? "Unable to load the requested data. Check your connection and retry the read."
      : "Unable to confirm this change. Check its current state before retrying.",
  );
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
