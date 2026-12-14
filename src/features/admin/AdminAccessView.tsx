import {
  ArrowLeft,
  BookOpen,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  CircleAlert,
  FileLock2,
  KeyRound,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  SlidersHorizontal,
} from "lucide-react";
import "./admin.css";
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
    {
      name: "Overview",
      icon: LayoutDashboard,
      description: "Review recorded AI usage and operating costs.",
    },
    {
      name: "AI Jobs",
      icon: BriefcaseBusiness,
      description: "Inspect saved jobs and manage their next steps.",
    },
    {
      name: "Quotas",
      icon: SlidersHorizontal,
      description: "Manage usage limits with a clear audit trail.",
    },
    {
      name: "Errors & Incidents",
      icon: CircleAlert,
      description: "Review incidents and follow up on saved operational events.",
    },
    {
      name: "Privacy Requests",
      icon: FileLock2,
      description: "Review account data requests and controlled processing.",
    },
    {
      name: "Permissions & RBAC",
      icon: KeyRound,
      description: "Manage account access and application roles in one place.",
    },
    {
      name: "Content",
      icon: BookOpen,
      description: "Give AI the knowledge it needs to support your learners.",
    },
  ];
  const selected = tabs.find((item) => item.name === tab)!;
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
    <main className="ui-admin-workspace admin-workspace">
      <a
        className="ui-button admin-skip"
        href="#admin-content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("admin-content")?.focus();
        }}
      >
        Skip to admin content
      </a>
      <aside className="admin-sidebar">
        <a href="#today" className="ui-button admin-brand" aria-label="BandUp learning workspace">
          <span className="admin-brand-mark" aria-hidden="true">
            b.
          </span>
          <span>
            BandUp<span className="admin-brand-caption">Administration</span>
          </span>
        </a>
        <p className="admin-nav-label">Workspace</p>
        <nav aria-label="Admin sections" className="admin-nav">
          {tabs.map(({ name, icon: Icon }) => (
            <button
              key={name}
              type="button"
              aria-current={tab === name ? "page" : undefined}
              disabled={!snapshot}
              onClick={() => setTab(name)}
            >
              <Icon size={18} strokeWidth={1.7} aria-hidden="true" />
              <span>{name}</span>
            </button>
          ))}
        </nav>
        <div className="admin-sidebar-footer">
          <a className="ui-button" href="#today">
            <ArrowLeft size={17} aria-hidden="true" />
            Return to learning workspace
          </a>
          <button
            type="button"
            onClick={() =>
              logoutSession().catch(() => setError("Sign out could not be confirmed. Retry."))
            }
          >
            <LogOut size={17} aria-hidden="true" />
            Sign out
          </button>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-topbar">
          <div>
            <span className="admin-eyebrow">BandUp workspace</span>
            <h1>Admin Console</h1>
          </div>
          <button
            type="button"
            className="ui-button admin-refresh"
            onClick={() => setAttempt((value) => value + 1)}
          >
            <RefreshCw size={16} aria-hidden="true" />
            Refresh access
          </button>
        </header>
        <section className="admin-hero" aria-labelledby="admin-section-title">
          <div>
            <p className="admin-eyebrow">Administration / {tab}</p>
            <h2 id="admin-section-title">{tab}</h2>
            <p>{selected.description}</p>
          </div>
          <span className="admin-hero-icon" aria-hidden="true">
            <selected.icon size={38} strokeWidth={1.3} />
          </span>
        </section>
        <section className="admin-access" aria-labelledby="admin-access-title">
          <div className="admin-access-label">
            <KeyRound size={19} aria-hidden="true" />
            <div>
              <h2 id="admin-access-title">{snapshot ? "Verified access" : "Account access"}</h2>
              <p>{snapshot ? "Account access" : "Server verification required"}</p>
            </div>
          </div>
          {snapshot ? (
            <ul aria-label="Assigned roles" className="admin-role-list">
              <li>
                {snapshot.roles.includes("ADMIN") ? "Admin" : "Limited administrative access"}
              </li>
            </ul>
          ) : (
            <p role="status">
              {error ? "Access could not be verified." : "Verifying admin access…"}
            </p>
          )}
        </section>
        {error ? (
          <p className="admin-error" role="status">
            {error}
          </p>
        ) : null}
        <section
          id="admin-content"
          tabIndex={-1}
          className="admin-content ui-surface"
          aria-label={tab}
        >
          {snapshot ? (
            <>
              {tab === "Permissions & RBAC" ? (
                <>
                  <details className="admin-grants">
                    <summary>
                      Verified server permissions <span>{snapshot.permissions.length}</span>
                    </summary>
                    <ul aria-label="Verified server permissions" className="admin-role-list">
                      {snapshot.permissions.map((grant) => (
                        <li key={grant}>{grant}</li>
                      ))}
                    </ul>
                  </details>
                  <IdentityAccessPanel permissions={snapshot.permissions} />
                </>
              ) : null}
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
          ) : null}
          {!snapshot ? (
            <div className="admin-awaiting">
              <ChartNoAxesCombined size={32} strokeWidth={1.4} aria-hidden="true" />
              <h3>{error ? "Access unavailable" : "Checking your workspace"}</h3>
              <p>
                {error
                  ? "Refresh access to try verification again."
                  : "Your available tools will appear after access is verified."}
              </p>
            </div>
          ) : null}
        </section>
      </div>
    </main>
  );
}
