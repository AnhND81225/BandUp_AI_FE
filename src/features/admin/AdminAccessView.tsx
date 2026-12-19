import { FloatingBar } from "../../components/layout/FloatingBar";
import { useTranslation } from "react-i18next";
import { DeviceLanguage } from "../../components/common/DeviceLanguage";

import { tr } from "../../i18n";
import { Brand } from "../../components/common/Brand";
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
  useTranslation();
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
        {tr("Skip to admin content")}
      </a>
      <FloatingBar className="admin-bar">
        <a
          href="#today"
          className="ui-button admin-brand"
          aria-label={tr("BandUp learning workspace")}
        >
          <Brand />
        </a>
        <div className="admin-tools">
          <DeviceLanguage compact />
          <a
            className="ui-button"
            href="#today"
            aria-label={tr("Return to learning workspace")}
            title={tr("Return to learning workspace")}
          >
            <ArrowLeft size={17} aria-hidden="true" />
            <span>{tr("Return to learning workspace")}</span>
          </a>
          <button
            type="button"
            aria-label={tr("Sign out")}
            title={tr("Sign out")}
            onClick={() =>
              logoutSession().catch(() => setError("Sign out could not be confirmed. Retry."))
            }
          >
            <LogOut size={17} aria-hidden="true" />
            <span>{tr("Sign out")}</span>
          </button>
        </div>
      </FloatingBar>
      <div className="admin-main">
        <div className="admin-topbar">
          <h1>{tr("Admin Console")}</h1>
          <button
            type="button"
            className="ui-button admin-refresh"
            onClick={() => setAttempt((value) => value + 1)}
          >
            <RefreshCw size={16} aria-hidden="true" />
            {tr("Refresh access")}
          </button>
        </div>
        <nav aria-label={tr("Admin sections")} className="admin-nav">
          {tabs.map(({ name, icon: Icon }) => (
            <button
              key={name}
              type="button"
              aria-current={tab === name ? "page" : undefined}
              disabled={!snapshot}
              onClick={() => setTab(name)}
            >
              <Icon size={18} strokeWidth={1.7} aria-hidden="true" />
              <span>{tr(name)}</span>
            </button>
          ))}
        </nav>
        <section className="admin-hero" aria-labelledby="admin-section-title">
          <h2 id="admin-section-title">{tr(tab)}</h2>
          <p>{tr(selected.description)}</p>
        </section>
        <section className="admin-access" aria-labelledby="admin-access-title">
          <div className="admin-access-label">
            <KeyRound size={19} aria-hidden="true" />
            <div>
              <h2 id="admin-access-title">{snapshot ? "Verified access" : tr("Account access")}</h2>
              <p>{snapshot ? tr("Account access") : "Server verification required"}</p>
            </div>
          </div>
          {snapshot ? (
            <ul aria-label={tr("Assigned roles")} className="admin-role-list">
              <li>
                {snapshot.roles.includes("ADMIN") ? tr("Admin") : "Limited administrative access"}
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
                      {tr("Verified server permissions")} <span>{snapshot.permissions.length}</span>
                    </summary>
                    <ul aria-label={tr("Verified server permissions")} className="admin-role-list">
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
                  <p role="status">{tr("This account has no content management permission.")}</p>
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
