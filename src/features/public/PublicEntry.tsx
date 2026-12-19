import { FloatingBar } from "../../components/layout/FloatingBar";
import { Menu, X } from "lucide-react";
import { BowlGlowCanvas } from "../../components/common/BowlGlowCanvas";
import { Brand } from "../../components/common/Brand";
import { DotArrowButton } from "../../components/common/DotArrowButton";
import { DeviceLanguage } from "../../components/common/DeviceLanguage";
import { UI, t } from "../../data/studyCopy";
import { useTranslation } from "react-i18next";
import { tr } from "../../i18n";
import { useEffect, useState, useRef } from "react";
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
  const { i18n } = useTranslation();
  useEffect(() => {
    document.documentElement.lang = i18n.language;
  }, [i18n.language]);
  // Keep the protected hash intact for native auth's existing return-location handling.
  const [view, setView] = useState<"landing" | "login">(() =>
    window.location.hash && window.location.hash !== "#today" ? "login" : "landing",
  );
  const [menu, setMenu] = useState(false);
  const [cta, setCta] = useState(false);
  const sections = useRef<Record<string, HTMLElement | null>>({});
  const lang = i18n.language === "vi" ? "vi" : "en";
  const login = () => {
    setMenu(false);
    setView("login");
  };
  function scroll(id: string) {
    setMenu(false);
    sections.current[id]?.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }
  useEffect(() => {
    const update = () => {
      if (window.location.hash && window.location.hash !== "#today") setView("login");
    };
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    document
      .querySelector<HTMLElement>(view === "login" ? "#login-title" : "#public-main")
      ?.focus({ preventScroll: true });
  }, [view]);
  const showLogin = view === "login";
  return (
    <div className="bandup-public study-entry">
      <BowlGlowCanvas mode={showLogin ? "static" : "scroll"} />
      <FloatingBar className={cta ? "nav-cta-on" : ""}>
        <button
          onClick={() => {
            setMenu(false);
            setView("landing");
            window.scrollTo(0, 0);
          }}
        >
          <Brand />
        </button>
        {!showLogin && (
          <nav className="hidden lg:flex gap-[30px]">
            <button onClick={() => scroll("skills-section")}>{t(UI.nav.discover, lang)}</button>
            <button onClick={() => scroll("statement-section")}>
              {t(UI.nav.howItWorks, lang)}
            </button>
            <button onClick={login}>{t(UI.nav.library, lang)}</button>
          </nav>
        )}
        <div className="flex items-center gap-2">
          <DeviceLanguage compact />
          {!showLogin && (
            <>
              <button className="px-2" onClick={login}>
                {t(UI.nav.login, lang)}
              </button>
              <div className="navcta hidden sm:block" inert={!cta}>
                <DotArrowButton onClick={login} className="w-[146px]">
                  {t(UI.nav.start, lang)}
                </DotArrowButton>
              </div>
              <button
                type="button"
                className="flex h-9 w-9 lg:hidden items-center justify-center"
                aria-expanded={menu}
                aria-label="Menu"
                onClick={() => setMenu(!menu)}
              >
                {menu ? <X size={16} /> : <Menu size={16} />}
              </button>
            </>
          )}
        </div>
      </FloatingBar>
      {menu && !showLogin && (
        <div
          className="fixed inset-x-[var(--gut)] top-[74px] z-50 flex flex-col gap-1 rounded-3xl bg-white p-4 shadow-[0_24px_60px_-20px_rgba(11,29,58,0.28)] ring-1 ring-[#0b1d3a]/8 lg:hidden"
          onKeyDown={(e) => {
            if (e.key === "Escape") setMenu(false);
          }}
        >
          <button className="p-3 text-left" onClick={() => scroll("skills-section")}>
            {t(UI.nav.discover, lang)}
          </button>
          <button className="p-3 text-left" onClick={() => scroll("statement-section")}>
            {t(UI.nav.howItWorks, lang)}
          </button>
          <button className="p-3 text-left" onClick={login}>
            {t(UI.nav.library, lang)}
          </button>
          <DotArrowButton onClick={login}>{t(UI.nav.start, lang)}</DotArrowButton>
        </div>
      )}
      <a
        className="ui-button public-skip"
        href="#public-main"
        onClick={(event) => {
          event.preventDefault();
          document.querySelector<HTMLElement>(showLogin ? "#login-title" : "#public-main")?.focus();
        }}
      >
        {tr("Skip to content")}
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
                  {tr("Unable to reach the backend.")}{" "}
                  <button type="button" onClick={onRetry}>
                    {tr("Retry")}
                  </button>
                </>
              )}
            </div>
          ) : null}
          <main id="public-main" tabIndex={-1}>
            <LandingView
              lang={lang}
              onNavigate={login}
              scrollRefMap={sections}
              onLandingCtaChange={setCta}
            />
          </main>
        </>
      )}
    </div>
  );
}
