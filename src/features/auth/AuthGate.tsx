import { appLocation } from "../../services/routes";
import { recoveryGet, recoverySet, recoveryRemove } from "../../services/recoveryStorage";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { loadAdminPermissions } from "../../services/admin";
import { api, startSessionRequests, stopSessionRequests } from "../../services/api";

const SubjectContext = createContext("");
const AdminContext = createContext(false);
export const useAdminAccess = () => useContext(AdminContext);
export function useSessionSubject() {
  const subject = useContext(SubjectContext);
  if (!subject) throw new Error("An authenticated session is required for account storage.");
  return subject;
}

export function AuthGate({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<"loading" | "ready" | "anonymous" | "error">("loading");
  const [subject, setSubject] = useState("");
  const [adminAccess, setAdminAccess] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    api<{ authenticated: boolean; subject?: string }>("/auth/session", {
      signal: controller.signal,
    })
      .then((s) => {
        if (controller.signal.aborted) return;
        if (s.authenticated && s.subject) {
          startSessionRequests();
          const intended = recoveryGet("bandup_return_hash", "session");
          if (intended && ["admin", "settings"].includes(appLocation(intended).route)) {
            recoveryRemove("bandup_return_hash", "session");
            window.location.hash = intended;
          }
          setSubject(s.subject);
          setStatus("ready");
          loadAdminPermissions(controller.signal)
            .then(() => {
              if (!controller.signal.aborted) setAdminAccess(true);
            })
            .catch(() => {
              if (!controller.signal.aborted) setAdminAccess(false);
            });
        } else setStatus("anonymous");
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus("error");
      });
    const expired = () => {
      stopSessionRequests();
      setAdminAccess(false);
      setSubject("");
      setStatus("anonymous");
    };
    window.addEventListener("bandup:session-expired", expired);
    return () => {
      controller.abort();
      window.removeEventListener("bandup:session-expired", expired);
    };
  }, []);
  if (status === "ready")
    return (
      <SubjectContext.Provider key={subject} value={subject}>
        <AdminContext.Provider value={adminAccess}>{children}</AdminContext.Provider>
      </SubjectContext.Provider>
    );
  const login = () => {
    recoverySet("bandup_return_hash", window.location.hash, "session");
    window.location.assign("/oauth2/authorization/bandup");
  };
  return (
    <main className="min-h-screen flex items-center justify-center bg-background p-xl">
      <section className="ui-surface bg-surface border border-border rounded-lg p-xl w-full max-w-(--container-md) flex flex-col gap-lg">
        <h1 className="font-headline text-headline-lg">BandUp AI</h1>
        <p role="status">
          {status === "loading"
            ? "Checking your session…"
            : status === "error"
              ? "Unable to reach the backend. Please retry."
              : "Sign in to access your private learning workspace."}
        </p>
        {status === "anonymous" ? (
          <button
            type="button"
            className="ui-button bg-primary text-on-primary rounded px-lg py-sm"
            onClick={login}
          >
            Sign in / Create account
          </button>
        ) : null}
        {status === "error" ? (
          <button className="ui-button" type="button" onClick={() => window.location.reload()}>
            Retry
          </button>
        ) : null}
      </section>
    </main>
  );
}
