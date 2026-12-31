import { Mascot } from "../common/Mascot";
import { FloatingBar } from "./FloatingBar";
import { StudyMascotCorner } from "../common/StudyMascotCorner";
import { tr } from "../../i18n";
import { LanguagePicker } from "../common/LanguagePicker";
import { CoachDraft } from "../../features/knowledge/LanguageTools";
import { CoachReferences, ReplySources } from "./CoachReferences";
import { Brand } from "../common/Brand";
import {
  MessageSquare,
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
    matchRoutes: ["learning-hub", "reading-studio", "listening-studio", "assessment"],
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
  coachEnabled?: boolean;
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
  coachEnabled = true,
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

    coachOpen: regularCoach,
    setCoachOpen: setRegularCoach,
    vietnamese: vi,

    coachMessages,
    sendCoachQuestion,
    coachLoading,
    coachAttemptId,
    refreshCoach,
  } = useAppStore();

  const [hubCoach, setHubCoach] = useState(false);
  const hub = [
    "learning-hub",
    "ai-studio",
    "knowledge-hub",
    "speaking-studio",
    "my-progress",
  ].includes(route);
  const coachOpen = coachEnabled && (hub ? hubCoach : regularCoach);
  const setCoachOpen = hub ? setHubCoach : setRegularCoach;
  const names: Partial<Record<typeof route, string>> = {
    today: "Hành trình",
    "learning-hub": "Luyện kỹ năng",
    "ai-studio": "AI Studio",
    "knowledge-hub": "Từ vựng & ngữ pháp",
    "my-progress": "Tiến độ",
    "exam-center": "Thi thử",
    settings: "Cài đặt",
    admin: "Quản trị",
  };
  const adminAccess = useAdminAccess();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [coachExpanded, setCoachExpanded] = useState(false);
  const [desktop, setDesktop] = useState(() => window.matchMedia("(min-width: 1024px)").matches);
  React.useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const update = () => setDesktop(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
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
        const label = vi ? (names[item.route] ?? item.label) : item.label;
        const isActive =
          item.route === route || (item.matchRoutes ? item.matchRoutes.includes(route) : false);
        return (
          <button
            key={item.route}
            type="button"
            onClick={() => {
              navigate(item.route, item.route === "knowledge-hub" ? { study: "due" } : undefined);
              onAfterSelect?.();
            }}
            aria-label={label}

            aria-current={isActive ? "page" : undefined}
            className={`ui-button ui-nav-item flex items-center gap-md px-md py-sm rounded font-label text-label-lg transition-colors duration-150 ease-out text-left whitespace-nowrap shrink-0 ${
              isActive
                ? "bg-primary-container text-on-primary-container"
                : "text-on-surface-secondary hover:bg-surface-subtle hover:text-on-surface"
            }`}
          >
            <item.icon size={19} strokeWidth={1.8} aria-hidden className="shrink-0" />
            <span className="truncate">{label}</span>
          </button>
        );
      })}
    </nav>
  );

  const renderCoachContent = (onClose: () => void) =>
    route === "diagnostic" ? (
      <>
        <button type="button" className="self-end" aria-label={tr("Close")} onClick={onClose}>
          <X />
        </button>
        <p role="note">
          {tr(
            "Coaching and hints are unavailable during diagnostic and independent transfer checks.",
          )}
        </p>
      </>
    ) : (
      <>
        <header className="flex items-center gap-xs pb-md border-b border-border shrink-0">
          <Mascot variant="avatar" className="h-11 w-11 shrink-0" ariaLabel="BandUp AI Coach" />
          <h2 className="font-title text-title-md flex-1">BandUp Coach</h2>
          {coachAttemptId && (
            <button
              type="button"
              className="ui-icon-button coach-tool"
              aria-label={tr("Refresh saved conversation")}
              title={tr("Refresh saved conversation")}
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
              aria-label={tr("Expand AI Coach")}
              title={tr("Full screen")}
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
              {coachContext} {tr("tip")}
            </span>
            <strong className="text-body-sm">{coachInsightTitle}</strong>
            <p className="text-body-sm text-on-surface-secondary">{coachInsightBody}</p>
          </div>
          {coachAttemptId && suggested && (
            <div className="flex flex-col gap-xs text-body-sm">
              <span>{tr("Chat uses your guided Writing task.")}</span>
              <button
                type="button"
                className="ui-button"
                disabled={!!coachInput || coachLoading}
                onClick={() => setCoachInput(suggested)}
              >
                {tr("Draft a question for this page")}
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
                {tr("Recent studio sessions")}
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
              <strong>{tr("Start a conversation")}</strong>
              <p className="text-on-surface-secondary">
                {tr(
                  "Open a guided Writing task to ask for hints and save your replies with the task.",
                )}
              </p>
              <a
                className="ui-button self-start"
                href="#learning-hub"
                onClick={() => setCoachExpanded(false)}
              >
                {tr("Choose a writing task")}
              </a>
            </div>
          ) : (
            <div
              role="log"
              aria-label={tr("Saved conversation")}
              className="flex flex-col gap-md text-body-sm"
            >
              {!messages.length && !coachLoading && (
                <p>{tr("Ask for a hint or an explanation about your saved task.")}</p>
              )}
              {messages.map((m) => (
                <div key={m.id} className={"coach-message coach-" + m.role}>
                  <strong className="font-label text-label-sm">
                    {m.role === "user"
                      ? tr("You")
                      : m.role === "error"
                        ? tr("Conversation update")
                        : "AI Coach"}
                  </strong>
                  <p
                    lang={m.responseLanguage}
                    className="whitespace-pre-wrap [overflow-wrap:anywhere]"
                  >
                    {m.text}
                  </p>
                  {m.role === "assistant" && <ReplySources reply={m} />}
                </div>
              ))}
              {coachLoading && (
                <p role="status" className="text-on-surface-secondary">
                  {tr("Checking for a reply…")}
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
              {tr("Guided practice · Saved task")}
            </label>
            <div className="flex items-center gap-sm">
              <textarea
                id="coach-question"
                rows={2}
                maxLength={2500}
                disabled={coachLoading}
                value={coachInput}
                onChange={(e) => setCoachInput(e.target.value)}
                placeholder={tr("Ask for a hint…")}
                className="ui-control flex-1 min-w-0 rounded border border-border bg-background p-sm text-body-sm resize-none"
              />
              <button
                type="submit"
                disabled={coachLoading || coachInput.trim().length < 2}
                aria-label={tr("Send question to AI Coach")}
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
      data-page={route}
      className="ui-app-shell study-shell min-h-screen flex flex-col lg:flex-row text-on-surface"
    >
      <FloatingBar>
        <button onClick={() => navigate("today")}>
          <Brand />
        </button>
        <nav className="hidden lg:flex gap-[24px]" aria-label={tr("Primary navigation")}>
          {(
            [
              ["today", "Today", "Hôm nay"],
              ["learning-hub", "Practice", "Luyện tập"],
              ["knowledge-hub", "Review", "Ôn tập"],
              ["exam-center", "Mock Tests", "Thi thử"],
              ["my-progress", "Progress", "Tiến độ"],
            ] as const
          ).map(([key, en, vn]) => {
            const active =
              route === key ||
              NAV_ITEMS.find((item) => item.route === key)?.matchRoutes?.includes(route) ||
              (key === "learning-hub" &&
                ["writing-studio", "writing-task1", "speaking-studio", "ai-studio"].includes(
                  route,
                ));
            return (
              <button
                key={key}
                aria-current={active ? "page" : undefined}
                aria-label={key === "knowledge-hub" ? tr("Browse reviewed knowledge") : undefined}
                onClick={() =>
                  navigate(key, key === "knowledge-hub" ? { study: "due" } : undefined)
                }
              >
                {vi ? vn : en}
              </button>
            );
          })}
        </nav>
        <div className="study-tools">
          <div className="hidden lg:block">
            <LanguagePicker compact />
          </div>
          {coachEnabled && (
            <>
              <button
                className="hidden lg:flex study-chat"
                aria-label={coachOpen ? "Hide AI Coach" : "Show AI Coach"}
                aria-expanded={coachOpen}
                onClick={() => setCoachOpen(!coachOpen)}
              >
                <MessageSquare size={14} color="#5b7cf0" />
                AI Coach
              </button>
              <button
                className="lg:hidden"
                onClick={() => setCoachExpanded(true)}
                aria-haspopup="dialog"
                aria-expanded={coachExpanded}
              >
                AI Coach
              </button>
            </>
          )}
          <button
            className="study-avatar hidden lg:block"
            aria-label={tr("Open profile settings")}
            onClick={() => navigate("settings")}
          >
            {profile.name
              .trim()
              .split(/\s+/)
              .slice(-2)
              .map((part) => part[0])
              .join("")
              .toUpperCase() || "?"}
          </button>
          <button
            aria-label={tr("Open navigation menu")}
            aria-haspopup="dialog"
            aria-expanded={mobileNavOpen}
            onClick={() => setMobileNavOpen(true)}
          >
            <span aria-hidden className="material-symbols-outlined">
              menu
            </span>
          </button>
        </div>
      </FloatingBar>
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
                  aria-label={tr("Close navigation menu")}
                  className="ui-icon-button inline-flex items-center justify-center w-8 h-8 rounded text-on-surface-secondary hover:bg-surface-subtle"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    close
                  </span>
                </button>
              </div>
              {renderNavLinks(() => setMobileNavOpen(false))}
              <LanguagePicker />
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
                  {tr("Goal")} {profile.targetBand.replace("Band ", "")}
                </span>
              </div>
            </div>
          </aside>
        </MobileDrawer>
      ) : null}

      {coachEnabled && coachExpanded ? (
        <MobileDrawer label="AI Coach" onClose={() => setCoachExpanded(false)}>
          <div className="coach-fullscreen">
            <div className="coach-workspace">
              {renderCoachContent(() => setCoachExpanded(false))}
            </div>
          </div>
        </MobileDrawer>
      ) : null}

      <main className="ui-workspace flex-1 min-w-0 flex flex-col gap-xl">
        {route !== "speaking-studio" && ROUTES[route].status === "PARTIAL" && ROUTES[route].note ? (
          <p role="note" className="border border-border rounded p-md bg-surface-subtle">
            {ROUTES[route].note}
          </p>
        ) : null}
        {onboardingIncomplete ? (
          <p role="status" className="border border-border rounded p-md">
            {vi ? "Chưa đặt mục tiêu." : "Set your study goal."}{" "}
            <button className="ui-button" type="button" onClick={() => navigate("onboarding")}>
              {vi ? "Tiếp tục" : "Continue setup"}
            </button>
          </p>
        ) : null}
        <CoachDraft.Provider
          value={
            coachEnabled && coachAttemptId && !coachInput && !coachLoading && route !== "diagnostic"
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

      {["reading-studio", "listening-studio", "speaking-studio"].includes(route) &&
        !coachOpen &&
        !coachExpanded && (
          <div className="studio-companion">
            <StudyMascotCorner emotion="focused" />
          </div>
        )}
      {/* Desktop Collapsible AI Coach Right Panel */}
      {coachOpen && desktop && !coachExpanded ? (
        <MobileDrawer right label={tr("Contextual AI Coach")} onClose={() => setCoachOpen(false)}>
          <aside
            aria-label={tr("Contextual AI Coach")}
            className="ui-coach-panel flex flex-col min-h-0 gap-lg"
          >
            {renderCoachContent(() => setCoachOpen(false))}
          </aside>
        </MobileDrawer>
      ) : null}
    </div>
  );
}
