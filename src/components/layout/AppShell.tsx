import { CoachDraft } from "../../features/knowledge/LanguageTools";
import { CoachReferences, ReplySources } from "./CoachReferences";
import { Brand } from "../common/Brand";
import {
  Maximize2,
  Minimize2,
  RefreshCw,
  X,
  Send,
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
  {
    route: "learning-hub",
    label: "Learning Hub",
    icon: BookOpen,
    matchRoutes: ["learning-hub", "reading-studio", "listening-studio"],
  },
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
  referenceTopic?: string;
  coachPrompt?: string;
  coachInsightTitle?: string;
  coachInsightBody?: string;

  coachQuickActions?: CoachQuickAction[];
  coachQuickActionsLabel?: string;
  coachRecentItems?: CoachRecentItem[];
}

export function AppShell({
  children,
  coachContext,
  referenceTopic,
  coachPrompt,
  coachInsightTitle = "Evidence before progress",
  coachInsightBody = "Open a saved writing attempt for grounded coaching. Independent checks determine assessed progress.",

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
    coachAttemptId,
    refreshCoach,
  } = useAppStore();

  const adminAccess = useAdminAccess();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [coachExpanded, setCoachExpanded] = useState(false);
  const [coachInput, setCoachInput] = useState("");

  const prompts: Partial<Record<typeof route, string>> = {
    "mistake-dna":
      "Which repeated pattern should I look for in my saved essay? Give one example and a hint.",
    "knowledge-hub":
      "Choose one expression in my saved writing and explain a more precise alternative.",
    "reading-studio":
      "Show me how to paraphrase one sentence from my saved writing while preserving its meaning.",
    "listening-studio":
      "Give me two similar phrases from my saved writing and explain how to tell them apart.",
    "speaking-studio": "Ask me one oral follow-up based on the topic of my saved writing.",
    "ai-studio":
      "Help me plan an argument for my saved task. Ask me for evidence before suggesting an outline.",
    "my-progress":
      "Use my saved writing and any available learning evidence to suggest one next exercise.",
    today: "Suggest a short exercise based on the weaknesses in my saved writing.",
  };
  const suggested = coachPrompt ?? prompts[route];
  const messages = coachMessages.saved ?? [];
  const stream = React.useRef<HTMLDivElement>(null);
  const expandButton = React.useRef<HTMLButtonElement>(null);
  const restoreFocus = React.useRef(false);
  React.useEffect(() => setCoachInput(""), [coachAttemptId]);
  React.useEffect(() => {
    if (stream.current && coachMessages.saved?.length)
      stream.current.scrollTop = stream.current.scrollHeight;
    if (!coachExpanded && restoreFocus.current) {
      expandButton.current?.focus();
      restoreFocus.current = false;
    }
  }, [coachMessages, coachExpanded, coachOpen, coachLoading]);

  const handleCoachSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (route === "diagnostic" || coachInput.trim().length < 2 || coachLoading) return;
    await sendCoachQuestion(coachContext, coachInput, () => setCoachInput(""));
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
        <header className="flex items-center gap-xs pb-md border-b border-border shrink-0">
          <Sparkles size={20} aria-hidden className="text-primary shrink-0" />
          <h2 className="font-title text-title-md flex-1">AI Coach</h2>
          {coachAttemptId && (
            <button
              type="button"
              className="ui-icon-button coach-tool"
              aria-label="Refresh saved conversation"
              title="Refresh saved conversation"
              disabled={coachLoading}
              onClick={refreshCoach}
            >
              <RefreshCw size={16} aria-hidden />
            </button>
          )}
          {!coachExpanded && (
            <button
              type="button"
              ref={expandButton}
              className="ui-icon-button coach-tool"
              aria-label="Expand AI Coach"
              title="Full screen"
              onClick={() => {
                restoreFocus.current = true;
                setCoachExpanded(true);
              }}
            >
              <Maximize2 size={16} aria-hidden />
            </button>
          )}
          <button
            type="button"
            className="ui-icon-button coach-tool"
            aria-label={coachExpanded ? "Close full screen" : "Collapse AI Coach panel"}
            onClick={onClose}
          >
            {coachExpanded ? <Minimize2 size={17} aria-hidden /> : <X size={18} aria-hidden />}
          </button>
        </header>
        <div ref={stream} className="flex flex-col gap-lg overflow-y-auto flex-1 min-h-0">
          <div className="coach-tip p-md rounded-md bg-ai-container flex flex-col gap-xs">
            <span className="font-label text-label-sm text-on-ai-container">
              {coachContext} tip
            </span>
            <strong className="text-body-sm">{coachInsightTitle}</strong>
            <p className="text-body-sm text-on-surface-secondary">{coachInsightBody}</p>
          </div>
          {coachAttemptId && suggested && (
            <div className="flex flex-col gap-xs text-body-sm">
              <span>Chat uses your guided Writing task.</span>
              <button
                type="button"
                className="ui-button"
                disabled={!!coachInput || coachLoading}
                onClick={() => setCoachInput(suggested)}
              >
                Draft a question for this page
              </button>
            </div>
          )}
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

          {route !== "exam-center" && (
            <CoachReferences
              topic={referenceTopic}
              key={profile.examTrack + route}
              track={profile.examTrack}
            />
          )}
          {!coachAttemptId ? (
            <div className="flex flex-col gap-sm text-body-sm">
              <strong>Start a conversation</strong>
              <p className="text-on-surface-secondary">
                Open a guided Writing task to ask for hints and save your replies with the task.
              </p>
              <a
                className="ui-button self-start"
                href="#learning-hub"
                onClick={() => setCoachExpanded(false)}
              >
                Choose a writing task
              </a>
            </div>
          ) : (
            <div
              role="log"
              aria-label="Saved conversation"
              className="flex flex-col gap-md text-body-sm"
            >
              {!messages.length && !coachLoading && (
                <p>Ask for a hint or an explanation about your saved task.</p>
              )}
              {messages.map((m) => (
                <div key={m.id} className={"coach-message coach-" + m.role}>
                  <strong className="font-label text-label-sm">
                    {m.role === "user"
                      ? "You"
                      : m.role === "error"
                        ? "Conversation update"
                        : "AI Coach"}
                  </strong>
                  <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{m.text}</p>
                  {m.role === "assistant" && <ReplySources reply={m} />}
                </div>
              ))}
              {coachLoading && (
                <p role="status" className="text-on-surface-secondary">
                  Checking for a reply…
                </p>
              )}
            </div>
          )}
        </div>
        {coachAttemptId && (
          <form
            onSubmit={handleCoachSubmit}
            className="flex flex-col gap-sm pt-md border-t border-border shrink-0"
          >
            <label
              htmlFor="coach-question"
              className="font-label text-label-sm text-on-surface-secondary"
            >
              Guided practice · Saved task
            </label>
            <div className="flex items-center gap-sm">
              <textarea
                id="coach-question"
                rows={2}
                maxLength={2500}
                disabled={coachLoading}
                value={coachInput}
                onChange={(e) => setCoachInput(e.target.value)}
                placeholder="Ask for a hint…"
                className="ui-control flex-1 min-w-0 rounded border border-border bg-background p-sm text-body-sm resize-none"
              />
              <button
                type="submit"
                disabled={coachLoading || coachInput.trim().length < 2}
                aria-label="Send question to AI Coach"
                className="ui-icon-button inline-flex items-center justify-center w-10 h-10 rounded bg-primary text-on-primary disabled:opacity-50 shrink-0"
              >
                <Send size={18} aria-hidden />
              </button>
            </div>
          </form>
        )}
      </>
    );

  return (
    <div
      className={`ui-app-shell min-h-screen flex flex-col lg:flex-row text-on-surface ${sidebarCollapsed ? "is-nav-collapsed" : ""}`}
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
            <Brand />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setCoachExpanded(true)}
          aria-haspopup="dialog"
          aria-expanded={coachExpanded}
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
                <Brand />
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

      {coachExpanded ? (
        <MobileDrawer label="AI Coach" onClose={() => setCoachExpanded(false)}>
          <div className="coach-fullscreen">
            <div className="coach-workspace">
              {renderCoachContent(() => setCoachExpanded(false))}
            </div>
          </div>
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
              <Brand compact={sidebarCollapsed} />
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
        <CoachDraft.Provider
          value={
            coachAttemptId && !coachInput && !coachLoading && route !== "diagnostic"
              ? (question) => {
                  setCoachInput(question);
                  setCoachExpanded(true);
                }
              : null
          }
        >
          {children}
        </CoachDraft.Provider>
      </main>

      {/* Desktop Collapsible AI Coach Right Panel */}
      {coachOpen ? (
        <aside
          aria-label="Contextual AI Coach"
          className="ui-coach-panel hidden lg:flex lg:flex-col justify-between w-[320px] shrink-0 min-h-screen sticky top-0 h-screen bg-surface border-l border-border p-lg gap-lg"
        >
          {!coachExpanded && renderCoachContent(() => setCoachOpen(false))}
        </aside>
      ) : null}
    </div>
  );
}
