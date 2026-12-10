import { OperationsPanel } from "./OperationsPanel";
import { IdentityAccessPanel } from "./IdentityAccessPanel";
import { AiOperationsView } from "./AiOperationsView";
import { ContentAdminView } from "./ContentAdminView";
import { useEffect, useState } from "react";
import { ApiError, logoutSession } from "../../services/api";
import { loadAdminPermissions, type AdminPermissions } from "../../services/admin";

export function AdminAccessView() {
  const [snapshot, setSnapshot] = useState<AdminPermissions | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [tab, setTab] = useState("Permissions & RBAC");
  const tabs = [
    "Overview",
    "AI Jobs",
    "Quotas",
    "Errors & Incidents",
    "Privacy Requests",
    "Permissions & RBAC",
    "Content",
  ];
  useEffect(() => {
    const controller = new AbortController();
    setSnapshot(null);
    setError("");
    loadAdminPermissions(controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setSnapshot(value);
      })
      .catch((reason) => {
        if (!controller.signal.aborted)
          setError(
            reason instanceof ApiError && reason.status === 403
              ? "Admin access is not permitted for this account."
              : "Unable to verify admin access. Retry before performing any action.",
          );
      });
    return () => controller.abort();
  }, [attempt]);
  return (
    <main className="ui-admin-workspace min-h-screen bg-background p-xl">
      <section className="ui-surface max-w-4xl mx-auto bg-surface border border-border rounded-lg p-xl flex flex-col gap-lg">
        <h1 className="font-headline text-headline-lg">Admin Console</h1>
        <div className="flex flex-wrap gap-lg">
          <a href="#today" className="text-primary underline">
            Return to learning workspace
          </a>
          <button
            type="button"
            className="ui-button text-primary underline"
            onClick={() =>
              logoutSession().catch(() => setError("Sign out could not be confirmed. Retry."))
            }
          >
            Sign out
          </button>
        </div>
        {error ? <p role="status">{error}</p> : null}
        {!snapshot ? (
          !error ? (
            <p role="status">Verifying admin access…</p>
          ) : null
        ) : (
          <>
            <nav
              aria-label="Admin sections"
              className="flex flex-wrap gap-sm border-b border-border pb-md"
            >
              {tabs.map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-current={tab === name ? "page" : undefined}
                  className={`ui-button px-md py-sm rounded ${tab === name ? "bg-primary-container text-on-primary-container" : "border border-border"}`}
                  onClick={() => setTab(name)}
                >
                  {name}
                </button>
              ))}
            </nav>
            <h2 className="font-title text-title-lg">Verified access</h2>
            <p>Assigned roles: {snapshot.roles.join(", ")}</p>
            {tab === "Permissions & RBAC" ? (
              <>
                <ul aria-label="Verified server permissions" className="list-disc pl-lg">
                  {snapshot.permissions.map((grant) => (
                    <li key={grant}>{grant}</li>
                  ))}
                </ul>
                <IdentityAccessPanel permissions={snapshot.permissions} />
              </>
            ) : (
              <h3 className="font-title text-title-md">{tab}</h3>
            )}
            {tab === "Content" ? (
              snapshot.permissions.some((p) => p.startsWith("content:")) ? (
                <ContentAdminView permissions={snapshot.permissions} />
              ) : (
                <p role="status">This account has no content management permission.</p>
              )
            ) : ["Overview", "AI Jobs", "Quotas"].includes(tab) ? (
              <AiOperationsView tab={tab} permissions={snapshot.permissions} />
            ) : tab === "Errors & Incidents" ? (
              <OperationsPanel permissions={snapshot.permissions} />
            ) : tab === "Privacy Requests" ? (
              <OperationsPanel privacy permissions={snapshot.permissions} />
            ) : null}
          </>
        )}
        <button
          type="button"
          className="ui-button self-start border border-border rounded px-lg py-sm"
          onClick={() => setAttempt((value) => value + 1)}
        >
          Refresh access
        </button>
      </section>
    </main>
  );
}
