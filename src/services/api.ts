export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = init.method ?? "GET";
  const headers = new Headers(init.headers);
  if (init.body) headers.set("Content-Type", "application/json");
  if (!["GET", "HEAD", "OPTIONS"].includes(method.toUpperCase())) {
    const response = await fetch("/api/v1/auth/csrf", { credentials: "same-origin", signal: init.signal });
    if (!response.ok) throw new ApiError(response.status, "Unable to establish a secure session.");
    const csrf = await response.json() as { token: string; headerName: string };
    headers.set(csrf.headerName, csrf.token);
  }
  const response = await fetch(`/api/v1${path}`, { ...init, headers, credentials: "same-origin" });
  const data = response.status === 204 ? undefined : await response.json();
  if (!response.ok) {
    if (response.status === 401) window.dispatchEvent(new Event("bandup:session-expired"));
    throw new ApiError(response.status, data?.detail ?? data?.title ?? "Request failed. Please try again.");
  }
  return data as T;
}
