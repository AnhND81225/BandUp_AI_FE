import { useEffect, useState, type ReactNode } from "react";
import { api } from "../../services/api";

export function AuthGate({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<"loading" | "ready" | "anonymous" | "error">("loading");
  useEffect(() => {
    const controller = new AbortController();
    api<{ authenticated: boolean }>("/auth/session", { signal: controller.signal })
      .then(s => setStatus(s.authenticated ? "ready" : "anonymous"))
      .catch(() => { if (!controller.signal.aborted) setStatus("error"); });
    const expired = () => setStatus("anonymous");
    window.addEventListener("bandup:session-expired", expired);
    return () => { controller.abort(); window.removeEventListener("bandup:session-expired", expired); };
  }, []);
  if (status === "ready") return children;
  const login = () => {
    sessionStorage.setItem("bandup_return_hash", window.location.hash);
    window.location.assign("/oauth2/authorization/bandup");
  };
  return <main className="min-h-screen flex items-center justify-center bg-background p-xl">
    <section className="bg-surface border border-border rounded-lg p-xl max-w-md flex flex-col gap-lg">
      <h1 className="font-headline text-headline-lg">BandUp AI</h1>
      <p role="status">{status === "loading" ? "Checking your session…" : status === "error" ? "Unable to reach the backend. Please retry." : "Sign in to access your private learning workspace."}</p>
      {status === "anonymous" ? <button type="button" className="bg-primary text-on-primary rounded px-lg py-sm" onClick={login}>Sign in / Create account</button> : null}
      {status === "error" ? <button type="button" onClick={() => window.location.reload()}>Retry</button> : null}
    </section>
  </main>;
}
