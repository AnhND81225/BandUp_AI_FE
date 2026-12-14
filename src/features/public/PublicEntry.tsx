import { useEffect, useState } from "react";
import { LandingView } from "./LandingView";
import { LoginView, type SessionStatus } from "./LoginView";
import "./public.css";

export default function PublicEntry({
  status,
  onLogin,
  onRegister,
  onRetry,
}: {
  status: SessionStatus;
  onLogin: () => void;
  onRegister: () => void;
  onRetry: () => void;
}) {
  // Keep the protected hash intact for native auth's existing return-location handling.
  const [view, setView] = useState<"landing" | "login">(() =>
    window.location.hash && window.location.hash !== "#today" ? "login" : "landing",
  );
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const update = () => {
      if (window.location.hash && window.location.hash !== "#today") setView("login");
    };
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    document
      .querySelector<HTMLElement>(view === "login" ? "#login-title" : "#public-main")
      ?.focus({ preventScroll: true });
  }, [view]);
  const showLogin = view === "login";
  return (
    <div className="bandup-public">
      <a
        className="ui-button public-skip"
        href="#public-main"
        onClick={(event) => {
          event.preventDefault();
          document.querySelector<HTMLElement>(showLogin ? "#login-title" : "#public-main")?.focus();
        }}
      >
        Skip to content
      </a>
      {showLogin ? (
        <LoginView
          status={status}
          onLogin={onLogin}
          onRegister={onRegister}
          onRetry={onRetry}
          onBack={() => setView("landing")}
        />
      ) : (
        <>
          {status !== "anonymous" ? (
            <div className="public-session-notice" role="status">
              {status === "loading" ? (
                "Checking your session…"
              ) : (
                <>
                  Unable to reach the backend.{" "}
                  <button type="button" onClick={onRetry}>
                    Retry
                  </button>
                </>
              )}
            </div>
          ) : null}
          <LandingView reducedMotion={reducedMotion} onOpenLogin={() => setView("login")} />
        </>
      )}
    </div>
  );
}
