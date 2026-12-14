import {
  Route,
  BookOpen,
  Sparkles,
  Library,
  Network,
  ClipboardCheck,
  Settings,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { ROUTES } from "../../services/routes";
import { useAdminAccess } from "../../features/auth/AuthGate";
import React, { useState } from "react";
import { ASSETS } from "../../data/assets";
import { useAppStore } from "../../store/useAppStore";
import { AppRoute } from "../../types/bandup";
import { MobileDrawer } from "../common/MobileDrawer";
import { SafeImage } from "../common/SafeImage";

interface NavItem {
  route: AppRoute;
  label: string;
  icon: LucideIcon;
  matchRoutes?: AppRoute[];
}

const NAV_ITEMS: NavItem[] = [
  { route: "today", label: "Learning Journey", icon: Route },
  { route: "learning-hub", label: "Learning Hub", icon: BookOpen },
  { route: "ai-studio", label: "AI Studio", icon: Sparkles },
  { route: "knowledge-hub", label: "Knowledge Hub", icon: Library },
  {
    route: "my-progress",
    label: "My Progress",
    icon: Network,
    matchRoutes: ["my-progress", "mistake-dna"],
  },
  {
    route: "exam-center",
    label: "Exam Center",
    icon: ClipboardCheck,
    matchRoutes: ["exam-center", "diagnostic"],
  },
  { route: "settings", label: "Settings", icon: Settings },
  { route: "admin", label: "Admin Console", icon: ShieldCheck },
];

export interface CoachQuickAction {
  label: string;
  icon?: string;
  onClick: () => void;
}

export interface CoachRecentItem {
  title: string;
  subtitle: string;
}

interface AppShellProps {
  children: React.ReactNode;
  coachContext: string;
  coachInsightTitle?: string;
  coachInsightBody?: string;
  coachPlaceholder?: string;
  coachInputLabel?: string;
  coachQuickActions?: CoachQuickAction[];
  coachQuickActionsLabel?: string;
  coachRecentItems?: CoachRecentItem[];
}

export function AppShell({
  children,
  coachContext,
  coachInsightTitle = "Evidence before progress",
  coachInsightBody = "Open a saved writing attempt for grounded coaching. Independent checks determine assessed progress.",
  coachPlaceholder = "Ask about your saved writing",
  coachInputLabel = "Ask AI Coach",
  coachQuickActions,
  coachQuickActionsLabel = "Quick adjustments",
  coachRecentItems,
}: AppShellProps) {
  const {
    route,
    navigate,
    profile,
    onboardingIncomplete,
    sidebarCollapsed,
    setSidebarCollapsed,
    coachOpen,
    setCoachOpen,
    coachMessages,
    sendCoachQuestion,
    coachLoading,
  } = useAppStore();

  const adminAccess = useAdminAccess();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileCoachOpen, setMobileCoachOpen] = useState(false);
  const [coachInput, setCoachInput] = useState("");

  const messages = coachMessages["saved"] ?? [];

  const handleCoachSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (route === "diagnostic" || !coachInput.trim() || coachLoading) return;
    const q = coachInput;
    if (await sendCoachQuestion(coachContext, q)) setCoachInput("");
  };

  const renderNavLinks = (onAfterSelect?: () => void) => (
    <nav className="ui-nav flex flex-col gap-xs">
      {NAV_ITEMS.filter((item) => item.route !== "admin" || adminAccess).map((item) => {
        const isActive =
          item.route === route || (item.matchRoutes ? item.matchRoutes.includes(route) : false);
        return (
          <button
            key={item.route}
            type="button"
            onClick={() => {
              navigate(item.route);
              onAfterSelect?.();
            }}
            aria-label={item.label}
            title={sidebarCollapsed && !onAfterSelect ? item.label : undefined}
            aria-current={isActive ? "page" : undefined}
            className={`ui-button ui-nav-item flex items-center gap-md px-md py-sm rounded font-label text-label-lg transition-colors duration-150 ease-out text-left whitespace-nowrap shrink-0 ${
              isActive
                ? "bg-primary-container text-on-primary-container"
                : "text-on-surface-secondary hover:bg-surface-subtle hover:text-on-surface"
            }`}
          >
            <item.icon size={19} strokeWidth={1.8} aria-hidden className="shrink-0" />
            {!sidebarCollapsed || onAfterSelect ? (
              <span className="truncate">{item.label}</span>
            ) : null}
          </button>
        );
      })}
    </nav>
  );

  const renderCoachContent = (onClose: () => void) =>
    route === "diagnostic" ? (
      <p role="note">
        Coaching and hints are unavailable during diagnostic and independent transfer checks.
      </p>
    ) : (
      <>
        <div className="flex flex-col gap-lg overflow-y-auto">
          <div className="flex items-center justify-between gap-sm pb-md border-b border-border">
            <div className="flex items-center gap-sm">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-ai-container text-on-ai-container shrink-0">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  auto_awesome
                </span>
              </span>
              <div className="flex flex-col min-w-0">
                <span className="font-title text-title-md text-on-surface">AI Coach</span>
                <span className="font-label text-label-sm text-on-surface-secondary truncate">
                  Context: {coachContext}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Collapse AI Coach panel"
              className="ui-icon-button inline-flex items-center justify-center w-8 h-8 rounded text-on-surface-secondary hover:bg-surface-subtle hover:text-on-surface transition-colors duration-150 shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          <div className="ui-panel p-md rounded-md bg-ai-container border border-border flex flex-col gap-sm">
            <span className="font-label text-label-md text-on-ai-container">
              {coachInsightTitle}
            </span>
            <p className="font-body text-body-sm text-on-surface text-pretty">{coachInsightBody}</p>
          </div>

          {coachQuickActions && coachQuickActions.length > 0 ? (
            <div className="flex flex-col gap-sm">
              <span className="font-label text-label-md text-on-surface-secondary">
                {coachQuickActionsLabel}
              </span>
              {coachQuickActions.map((act) => (
                <button
                  key={act.label}
                  type="button"
                  onClick={act.onClick}
                  className="ui-button w-full text-left p-md rounded-md border border-border bg-surface hover:bg-surface-subtle transition-colors duration-150 flex items-center justify-between gap-sm"
                >
                  <span className="font-body text-body-sm text-on-surface">{act.label}</span>
                  <span
                    className="material-symbols-outlined text-[16px] text-on-surface-secondary shrink-0"
                    aria-hidden="true"
                  >
                    {act.icon ?? "arrow_forward"}
                  </span>
                </button>
              ))}
            </div>
          ) : null}

          {coachRecentItems && coachRecentItems.length > 0 ? (
            <div className="flex flex-col gap-sm">
              <span className="font-label text-label-md text-on-surface-secondary">
                Recent studio sessions
              </span>
              {coachRecentItems.map((item) => (
                <div
                  key={item.title}
                  className="ui-panel p-md rounded-md border border-border bg-background flex flex-col gap-xs"
                >
                  <span className="font-label text-label-md text-on-surface">{item.title}</span>
                  <span className="font-body text-body-sm text-on-surface-secondary">
                    {item.subtitle}
                  </span>
                </div>
              ))}
            </div>
          ) : null}

          {messages.length > 0 ? (
            <div className="flex flex-col gap-sm pt-sm border-t border-border">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`ui-panel p-md rounded-md text-body-sm ${
                    m.role === "user"
                      ? "bg-primary-container text-on-primary-container ml-md"
                      : m.role === "error"
                        ? "bg-error-container text-on-error-container border border-border"
                        : "bg-background border border-border text-on-surface"
                  }`}
                >
                  {m.text}
                </div>
              ))}
            </div>
          ) : null}

          {coachLoading ? (
            <div className="ui-panel p-md rounded-md bg-ai-container border border-border text-body-sm text-on-ai-container">
              Thinking...
            </div>
          ) : null}
        </div>

        <form
          onSubmit={handleCoachSubmit}
          className="flex flex-col gap-sm pt-md border-t border-border shrink-0"
        >
          <label
            htmlFor={`coach-input-${coachContext}`}
            className="font-label text-label-sm text-on-surface-secondary"
          >
            {coachInputLabel}
          </label>
          <div className="flex items-center gap-xs">
            <input
              id={`coach-input-${coachContext}`}
              type="text"
              value={coachInput}
              onChange={(e) => setCoachInput(e.target.value)}
              placeholder={coachPlaceholder}
              className="ui-control flex-1 min-w-0 rounded border border-border bg-background px-md py-sm font-body text-body-sm text-on-surface placeholder:text-on-surface-secondary focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <button
              type="submit"
              disabled={coachLoading}
              aria-label="Send question to AI Coach"
              className="ui-icon-button inline-flex items-center justify-center w-9 h-9 rounded bg-primary text-on-primary hover:opacity-95 disabled:opacity-60 transition-opacity duration-150 shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                send
              </span>
            </button>
          </div>
        </form>
      </>
    );

  return (
    <div
      className={`ui-app-shell min-h-screen flex flex-col lg:flex-row bg-background text-on-surface ${sidebarCollapsed ? "is-nav-collapsed" : ""}`}
    >
      {/* Mobile / Tablet Top Bar */}
      <header className="ui-mobile-bar lg:hidden sticky top-0 z-30 bg-surface border-b border-border px-lg py-md flex items-center justify-between gap-md">
        <div className="flex items-center gap-md">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open navigation menu"
            aria-haspopup="dialog"
            aria-expanded={mobileNavOpen}
            className="ui-icon-button inline-flex items-center justify-center w-10 h-10 rounded bg-surface border border-border text-on-surface-secondary hover:bg-surface-subtle hover:text-on-surface transition-colors duration-150"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              menu
            </span>
          </button>
          <button
            type="button"
            onClick={() => navigate("today")}
            className="ui-brand-button flex items-center gap-sm text-left"
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-sm bg-primary text-on-primary">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                trending_up
              </span>
            </span>
            <span className="font-headline text-title-md text-on-surface whitespace-nowrap">
              BandUp AI
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMobileCoachOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={mobileCoachOpen}
          className="ui-button inline-flex items-center gap-xs px-md py-sm rounded bg-ai-container text-on-ai-container font-label text-label-md whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            auto_awesome
          </span>
          <span>AI Coach</span>
        </button>
      </header>

      {/* Mobile Nav Drawer */}
      {mobileNavOpen ? (
        <MobileDrawer label="Navigation menu" onClose={() => setMobileNavOpen(false)}>
          <aside className="relative z-10 w-[264px] max-w-[85vw] bg-surface border-r border-border p-lg flex flex-col justify-between h-full overflow-y-auto">
            <div className="flex flex-col gap-xl">
              <div className="flex items-center justify-between gap-sm">
                <div className="flex items-center gap-md">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-primary text-on-primary">
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      trending_up
                    </span>
                  </span>
                  <div className="flex flex-col">
                    <span className="font-headline text-title-md text-on-surface leading-tight">
                      BandUp AI
                    </span>
                    <span className="font-label text-label-sm text-on-surface-secondary">
                      IELTS Studio
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Close navigation menu"
                  className="ui-icon-button inline-flex items-center justify-center w-8 h-8 rounded text-on-surface-secondary hover:bg-surface-subtle"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    close
                  </span>
                </button>
              </div>
              {renderNavLinks(() => setMobileNavOpen(false))}
            </div>
            <div className="pt-lg border-t border-border flex items-center gap-md">
              <SafeImage
                src={ASSETS.learnerAvatar}
                alt={profile.name}
                className="w-9 h-9 rounded-full object-cover border border-border shrink-0"
              />
              <div className="flex flex-col min-w-0">
                <span className="font-label text-label-lg text-on-surface truncate">
                  {profile.name}
                </span>
                <span className="font-label text-label-sm text-on-surface-secondary tabular-nums">
                  Goal {profile.targetBand.replace("Band ", "")}
                </span>
              </div>
            </div>
          </aside>
        </MobileDrawer>
      ) : null}

      {/* Mobile AI Coach Drawer */}
      {mobileCoachOpen ? (
        <MobileDrawer label="AI Coach" onClose={() => setMobileCoachOpen(false)} right>
          <aside className="relative z-10 w-[320px] max-w-[90vw] bg-surface border-l border-border p-lg flex flex-col justify-between gap-lg h-full">
            {renderCoachContent(() => setMobileCoachOpen(false))}
          </aside>
        </MobileDrawer>
      ) : null}

      {/* Desktop Collapsible Left Sidebar */}
      <aside
        aria-label="Primary navigation"
        className={`ui-sidebar hidden lg:flex lg:flex-col justify-between shrink-0 min-h-screen bg-surface border-r border-border p-lg sticky top-0 h-screen ${
          sidebarCollapsed ? "w-[76px]" : "w-[248px]"
        }`}
      >
        <div className="flex flex-col gap-xl">
          <div className="flex items-center justify-between gap-sm px-xs">
            <button
              type="button"
              onClick={() => navigate("today")}
              aria-label="BandUp AI — Learning Journey"
              className="ui-icon-button flex items-center gap-md min-w-0 text-left"
            >
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-primary text-on-primary shrink-0">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  trending_up
                </span>
              </span>
              {!sidebarCollapsed ? (
                <div className="flex flex-col min-w-0">
                  <span className="font-headline text-title-md text-on-surface leading-tight whitespace-nowrap">
                    BandUp AI
                  </span>
                  <span className="font-label text-label-sm text-on-surface-secondary whitespace-nowrap">
                    IELTS Studio
                  </span>
                </div>
              ) : null}
            </button>
            {!sidebarCollapsed ? (
              <button
                type="button"
                onClick={() => setSidebarCollapsed(true)}
                aria-label="Collapse sidebar"
                aria-expanded="true"
                className="ui-icon-button inline-flex items-center justify-center w-8 h-8 rounded text-on-surface-secondary hover:bg-surface-subtle hover:text-on-surface transition-colors duration-150 shrink-0"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  dock_to_right
                </span>
              </button>
            ) : null}
          </div>

          {sidebarCollapsed ? (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              aria-label="Expand sidebar"
              aria-expanded="false"
              className="ui-icon-button inline-flex items-center justify-center w-10 h-10 mx-auto rounded text-on-surface-secondary hover:bg-surface-subtle hover:text-on-surface"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                dock_to_left
              </span>
            </button>
          ) : null}

          {renderNavLinks()}
        </div>

        <button
          type="button"
          onClick={() => navigate("settings")}
          className="ui-profile-button pt-lg border-t border-border flex items-center gap-md px-xs text-left hover:opacity-90"
        >
          <SafeImage
            src={ASSETS.learnerAvatar}
            alt={profile.name}
            className="w-9 h-9 rounded-full object-cover border border-border shrink-0"
          />
          {!sidebarCollapsed ? (
            <div className="flex flex-col min-w-0">
              <span className="font-label text-label-lg text-on-surface truncate">
                {profile.name}
              </span>
              <span className="font-label text-label-sm text-on-surface-secondary tabular-nums whitespace-nowrap">
                Goal {profile.targetBand.replace("Band ", "")}
              </span>
            </div>
          ) : null}
        </button>
      </aside>

      {/* Main Workspace */}
      <main className="ui-workspace flex-1 min-w-0 p-lg md:p-xl lg:p-2xl flex flex-col gap-xl">
        <header className="ui-workspace-topbar">
          <button
            type="button"
            className="ui-knowledge-shortcut"
            onClick={() => navigate("knowledge-hub")}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <circle cx="10.5" cy="10.5" r="6.5" />
              <path d="m16 16 4 4" strokeLinecap="round" />
            </svg>
            <span>Browse reviewed knowledge</span>
          </button>
          <button
            type="button"
            className="ui-coach-toggle"
            aria-label={coachOpen ? "Hide AI Coach" : "Show AI Coach"}
            aria-expanded={coachOpen}
            onClick={() => setCoachOpen(!coachOpen)}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <path
                d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button
            type="button"
            className="ui-account-chip"
            aria-label="Open profile settings"
            onClick={() => navigate("settings")}
          >
            <SafeImage
              src={ASSETS.learnerAvatar}
              alt={profile.name}
              className="ui-account-avatar"
            />
            <span className="min-w-0">
              <strong>{profile.name}</strong>
              <small>Goal {profile.targetBand.replace("Band ", "")}</small>
            </span>
          </button>
        </header>
        {ROUTES[route].status === "PARTIAL" && ROUTES[route].note ? (
          <p role="note" className="border border-border rounded p-md bg-surface-subtle">
            {ROUTES[route].note}
          </p>
        ) : null}
        {onboardingIncomplete ? (
          <p role="status" className="border border-border rounded p-md">
            Setup incomplete. Complete your preferences to align available learning.{" "}
            <button className="ui-button" type="button" onClick={() => navigate("onboarding")}>
              Continue setup
            </button>
          </p>
        ) : null}
        {children}
      </main>

      {/* Desktop Collapsible AI Coach Right Panel */}
      {coachOpen ? (
        <aside
          aria-label="Contextual AI Coach"
          className="ui-coach-panel hidden lg:flex lg:flex-col justify-between w-[320px] shrink-0 min-h-screen sticky top-0 h-screen bg-surface border-l border-border p-lg gap-lg"
        >
          {renderCoachContent(() => setCoachOpen(false))}
        </aside>
      ) : null}
    </div>
  );
}
