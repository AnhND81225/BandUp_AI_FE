import { Brand } from "../../components/common/Brand";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ActionPillButton } from "../../components/common/ActionPillButton";
import { BowlGlowCanvas } from "./BowlGlowCanvas";
import { LandingFeaturesSection } from "./LandingFeaturesSection";
import {
  applyLetterReveal,
  LetterReveal,
  LetterRevealHandle,
  TextLineSegment,
} from "./LetterReveal";
import { StudyIllustration } from "./StudyIllustration";

interface LandingViewProps {
  onOpenLogin: () => void;
  reducedMotion: boolean;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

const HERO_LINES: TextLineSegment[][] = [
  [{ text: "Your IELTS practice," }],
  [{ text: "with a clearer " }, { text: "next step.", finalColor: "#6b55cd" }],
];

const STATEMENT_LINES: TextLineSegment[][] = [
  [{ text: "Practice. Review. Try again." }],
  [{ text: "Let your learning evidence guide the next step." }],
];

const DARK_LINES: TextLineSegment[][] = [
  [{ text: "Practice with purpose." }],
  [{ text: "Review with context." }],
];

const FEATURES = [
  {
    targetId: "feature-writing",
    title: "Writing practice",
    detail: "Reviewed Task 1 and Task 2 practice.",
    icon: (
      <svg
        viewBox="0 0 20 20"
        fill="none"
        className="w-[18px] h-[18px] text-[#6b55cd]"
        aria-hidden="true"
      >
        <path
          d="M3.5 14.2V16.5H5.8L14.4 7.9L12.1 5.6L3.5 14.2Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path d="M10.8 6.9L13.1 9.2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M9.5 16.5H16.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    targetId: "feature-speaking",
    title: "Recorded Speaking",
    detail: "Private audio and transcript review.",
    icon: (
      <svg
        viewBox="0 0 20 20"
        fill="none"
        className="w-[18px] h-[18px] text-[#6b55cd]"
        aria-hidden="true"
      >
        <rect
          x="7.2"
          y="3"
          width="5.6"
          height="9.2"
          rx="2.8"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path
          d="M4.5 9.8C4.5 12.8 6.9 15 10 15C13.1 15 15.5 12.8 15.5 9.8"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path d="M10 15V17.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    targetId: "feature-mistake-dna",
    title: "Mistake DNA",
    detail: "Track recurring grammar and phrasing patterns across attempts.",
    icon: (
      <svg
        viewBox="0 0 20 20"
        fill="none"
        className="w-[18px] h-[18px] text-[#6b55cd]"
        aria-hidden="true"
      >
        <circle cx="6" cy="6" r="2.2" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="14" cy="10" r="2.2" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="6" cy="14" r="2.2" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M8 6.9L12 9.1M12 10.9L8 13.1"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    targetId: "feature-todays-plan",
    title: "Study plans",
    detail: "Build your next session directly from saved evidence.",
    icon: (
      <svg
        viewBox="0 0 20 20"
        fill="none"
        className="w-[18px] h-[18px] text-[#6b55cd]"
        aria-hidden="true"
      >
        <rect
          x="3.5"
          y="4.2"
          width="13"
          height="12.3"
          rx="2.5"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path d="M3.5 8.2H16.5" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M7 11.8L9.1 13.7L13.2 10"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
];

export const LandingView: React.FC<LandingViewProps> = ({ onOpenLogin, reducedMotion }) => {
  const heroHandleRef = useRef<LetterRevealHandle>({
    spans: [],
    finalColors: [],
    totalCount: 0,
  });
  const statementHandleRef = useRef<LetterRevealHandle>({
    spans: [],
    finalColors: [],
    totalCount: 0,
  });
  const darkHandleRef = useRef<LetterRevealHandle>({
    spans: [],
    finalColors: [],
    totalCount: 0,
  });

  const statementWrapRef = useRef<HTMLDivElement | null>(null);
  const darkSplitRef = useRef<HTMLElement | null>(null);
  const illustrationRef = useRef<HTMLDivElement | null>(null);

  const [navCtaExpanded, setNavCtaExpanded] = useState(reducedMotion);
  const [darkBodyVisible, setDarkBodyVisible] = useState(reducedMotion);
  const navExpandedRef = useRef(reducedMotion);
  const darkBodyVisibleRef = useRef(reducedMotion);

  // Sync reducedMotion changes
  useEffect(() => {
    if (reducedMotion) {
      navExpandedRef.current = true;
      darkBodyVisibleRef.current = true;
      setNavCtaExpanded(true);
      setDarkBodyVisible(true);
    }
  }, [reducedMotion]);

  // Hero time-based letter reveal (1250ms, spread 0.35)
  useLayoutEffect(() => {
    if (reducedMotion) {
      applyLetterReveal(heroHandleRef.current, 1, 0.35, {
        ghostHex: "#ffffff",
        accentHex: "#6b55cd",
        defaultFinalHex: "#19191d",
      });
      return;
    }

    const duration = 1250;
    const startTime = performance.now();
    let rafId = 0;

    // Set initial invisible state before first paint
    applyLetterReveal(heroHandleRef.current, 0, 0.35, {
      ghostHex: "#ffffff",
      accentHex: "#6b55cd",
      defaultFinalHex: "#19191d",
    });

    const step = (now: number) => {
      if (document.hidden) {
        rafId = window.requestAnimationFrame(step);
        return;
      }
      const p = clamp01((now - startTime) / duration);
      applyLetterReveal(heroHandleRef.current, p, 0.35, {
        ghostHex: "#ffffff",
        accentHex: "#6b55cd",
        defaultFinalHex: "#19191d",
      });
      if (p < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  // Scroll-driven choreography for Scene 2 statement, navbar morph, and Scene 3 dark split
  useEffect(() => {
    if (reducedMotion) {
      applyLetterReveal(statementHandleRef.current, 1, 0.16, {
        ghostHex: "#ffffff",
        accentHex: "#6b55cd",
        defaultFinalHex: "#19191d",
      });
      applyLetterReveal(darkHandleRef.current, 1, 0.35, {
        ghostHex: "#52506b",
        accentHex: "#a5f3ee",
        defaultFinalHex: "#ffffff",
      });
      if (statementWrapRef.current) {
        statementWrapRef.current.style.transform = "translateY(0px)";
      }
      if (illustrationRef.current) {
        illustrationRef.current.style.transform = "scale(1)";
      }
      return;
    }

    let rafPending = false;
    let scrollFrame = 0;

    const updateFromScroll = () => {
      rafPending = false;
      if (document.hidden) return;

      const vh = Math.max(window.innerHeight, 1);
      const q = Math.max(0, window.scrollY / vh);

      // Scene 2: statement letter reveal & vertical rise
      const stmtProgress = clamp01((q - 0.56) / 2.03);
      applyLetterReveal(statementHandleRef.current, stmtProgress, 0.16, {
        ghostHex: "#ffffff",
        accentHex: "#6b55cd",
        defaultFinalHex: "#19191d",
      });

      const s = clamp01((q - 0.69) / 0.74);
      const translateY = 0.205 * Math.pow(1 - s, 2) * vh;
      if (statementWrapRef.current) {
        statementWrapRef.current.style.transform = `translate3d(0, ${translateY.toFixed(2)}px, 0)`;
      }

      // Navbar CTA morph threshold at ~40% statement reveal (with slight hysteresis)
      if (stmtProgress >= 0.4 && !navExpandedRef.current) {
        navExpandedRef.current = true;
        setNavCtaExpanded(true);
      } else if (stmtProgress < 0.34 && navExpandedRef.current) {
        navExpandedRef.current = false;
        setNavCtaExpanded(false);
      }

      // Scene 3: dark split headline reveal & illustration zoom-out
      if (darkSplitRef.current) {
        const splitTop = darkSplitRef.current.getBoundingClientRect().top;
        const darkProgress = clamp01((0.8 - splitTop / vh) / 0.65);

        applyLetterReveal(darkHandleRef.current, darkProgress, 0.35, {
          ghostHex: "#52506b",
          accentHex: "#a5f3ee",
          defaultFinalHex: "#ffffff",
        });

        if (darkProgress > 0.92 && !darkBodyVisibleRef.current) {
          darkBodyVisibleRef.current = true;
          setDarkBodyVisible(true);
        } else if (darkProgress < 0.85 && darkBodyVisibleRef.current) {
          darkBodyVisibleRef.current = false;
          setDarkBodyVisible(false);
        }

        const zoomProgress = clamp01((1.05 - splitTop / vh) / 0.85);
        const scale = 1.08 - 0.08 * zoomProgress;
        if (illustrationRef.current) {
          illustrationRef.current.style.transform = `scale(${scale.toFixed(4)})`;
        }
      }
    };

    const scheduleUpdate = () => {
      if (!rafPending) {
        rafPending = true;
        scrollFrame = window.requestAnimationFrame(updateFromScroll);
      }
    };

    // Initial synchronous sync for current scroll position
    updateFromScroll();

    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    document.addEventListener("visibilitychange", scheduleUpdate);

    return () => {
      window.cancelAnimationFrame(scrollFrame);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      document.removeEventListener("visibilitychange", scheduleUpdate);
    };
  }, [reducedMotion]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
    }
  };

  return (
    <div className="public-landing relative min-h-screen bg-[#f2f2f8] text-[#19191d] overflow-x-clip">
      {/* 96x60 mathematical bowl-glow canvas */}
      <BowlGlowCanvas reducedMotion={reducedMotion} />

      <header className="public-nav animate-nav-enter">
        <button type="button" className="public-brand" onClick={() => scrollToSection("practice")}>
          <Brand />
        </button>
        <nav aria-label="Introduction sections">
          <button type="button" onClick={() => scrollToSection("features")}>
            Practice
          </button>
          <button type="button" onClick={() => scrollToSection("learning-approach")}>
            Our approach
          </button>
          <button type="button" onClick={() => scrollToSection("workspace")}>
            Workspace
          </button>
        </nav>
        <div className="public-nav-actions">
          <button type="button" onClick={onOpenLogin}>
            Sign in
          </button>
          <div
            className={`public-nav-cta ${navCtaExpanded ? "is-expanded" : ""}`}
            inert={!navCtaExpanded}
          >
            <ActionPillButton label="Get started" onClick={onOpenLogin} />
          </div>
        </div>
      </header>

      {/* Main document flow */}
      <main id="public-main" tabIndex={-1} className="relative z-10">
        {/* SCENE 1 — BOWL-GLOW HERO */}
        <section
          id="practice"
          className="relative min-h-[100svh] flex flex-col justify-between pt-[108px] md:pt-[124px] pb-10 md:pb-14"
          style={{
            paddingLeft: "clamp(20px, 5.7vw, 82px)",
            paddingRight: "clamp(20px, 5.7vw, 82px)",
          }}
        >
          <div className="mx-auto w-full max-w-[1360px] flex-1 flex flex-col justify-between gap-10 lg:gap-12">
            {/* Top-left large headline + supporting copy + CTA */}
            <div className="max-w-[920px] pt-2 md:pt-4">
              <LetterReveal
                as="h1"
                lines={HERO_LINES}
                accessibleText="Your IELTS practice, with a clearer next step."
                handleRef={heroHandleRef}
                defaultFinalHex="#19191d"
                reducedMotion={reducedMotion}
                className="font-display font-medium text-[#19191d]"
                style={{
                  fontSize: "clamp(36px, 4.65vw, 70px)",
                  lineHeight: 1.06,
                  letterSpacing: "-0.035em",
                  textWrap: "balance",
                }}
              />

              <p
                className="animate-hero-rise mt-6 md:mt-7 max-w-[540px] text-[16px] md:text-[18px] leading-[1.55] text-[#676772]"
                style={{ animationDelay: "220ms" }}
              >
                Writing, recorded Speaking, and a plan for what comes next.
              </p>

              <div
                className="animate-hero-rise mt-7 md:mt-8 flex flex-wrap items-center gap-4 sm:gap-6"
                style={{ animationDelay: "360ms" }}
              >
                <ActionPillButton size="hero" label="Get started" onClick={() => onOpenLogin()} />

                <a
                  href="#learning-approach"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection("learning-approach");
                  }}
                  className="ui-button inline-flex items-center gap-2 min-h-[44px] px-3 text-[15px] font-medium text-[#19191d] hover:text-[#6b55cd] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#6b55cd] rounded-full"
                >
                  <span>Explore the approach</span>
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    className="w-4 h-4 text-[#676772]"
                    aria-hidden="true"
                  >
                    <path
                      d="M8 3.5V12.5M8 12.5L4.5 9M8 12.5L11.5 9"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </a>
              </div>
            </div>

            {/* Lower-right editorial feature grid with fine hairline dividers */}
            <div
              className="animate-hero-rise w-full flex justify-end"
              style={{ animationDelay: "500ms" }}
            >
              <div className="w-full lg:w-[640px] border-t border-[#19191d]/[0.09]">
                <div className="grid grid-cols-1 sm:grid-cols-2">
                  {FEATURES.map((item, idx) => {
                    const isLeftCol = idx % 2 === 0;
                    const isTopRow = idx < 2;
                    return (
                      <a
                        key={item.title}
                        href={`#${item.targetId}`}
                        onClick={(e) => {
                          e.preventDefault();
                          scrollToSection(item.targetId);
                        }}
                        className={`ui-button group block py-4 sm:py-5 transition-colors hover:bg-white/40 ${
                          isLeftCol ? "sm:pr-6 sm:border-r sm:border-[#19191d]/[0.09]" : "sm:pl-6"
                        } ${
                          isTopRow
                            ? "border-b border-[#19191d]/[0.09]"
                            : "border-b sm:border-b-0 border-[#19191d]/[0.09]"
                        }`}
                      >
                        <div className="flex items-start gap-3.5">
                          <div className="mt-0.5 shrink-0">{item.icon}</div>
                          <div>
                            <h2 className="text-[15px] font-display font-semibold tracking-[-0.01em] text-[#19191d] group-hover:text-[#6b55cd] transition-colors">
                              {item.title}
                            </h2>
                            <p className="mt-1 text-[13.5px] leading-[1.45] text-[#676772]">
                              {item.detail}
                            </p>
                          </div>
                        </div>
                      </a>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SCENE 2 — EXPANDING GLOW AND PINNED STATEMENT */}
        <section
          id="learning-approach"
          className={
            reducedMotion
              ? "relative py-20 md:py-28 px-5"
              : "relative min-h-[260vh] md:h-[306vh] md:-mt-[31vh]"
          }
        >
          <div
            className={
              reducedMotion
                ? "mx-auto max-w-[960px] flex items-center justify-center"
                : "sticky top-0 h-screen flex items-center justify-center px-5 sm:px-8"
            }
          >
            <div
              ref={statementWrapRef}
              className="w-full max-w-[980px] text-center will-change-transform"
            >
              <LetterReveal
                as="p"
                lines={STATEMENT_LINES}
                accessibleText="Practice. Review. Try again. Let your learning evidence guide the next step."
                handleRef={statementHandleRef}
                defaultFinalHex="#19191d"
                reducedMotion={reducedMotion}
                className="font-display font-medium text-[23px] sm:text-[32px] lg:text-[44px] leading-[1.24] tracking-[-0.028em]"
                style={{ textWrap: "balance" }}
              />
            </div>
          </div>
        </section>

        {/* SCENE 3 — DARK SPLIT PANEL */}
        <section
          id="workspace"
          ref={darkSplitRef}
          className="relative z-20 bg-[#18152b] text-white pt-20 pb-14 md:pt-28 md:pb-20 rounded-t-[28px] md:rounded-t-[36px]"
          style={{
            paddingLeft: "clamp(20px, 5.7vw, 82px)",
            paddingRight: "clamp(20px, 5.7vw, 82px)",
          }}
        >
          <div className="mx-auto max-w-[1360px] flex flex-col lg:flex-row items-center lg:items-stretch gap-12 lg:gap-10">
            {/* Left column: 58.3% on desktop */}
            <div className="w-full lg:w-[58.3%] flex">
              {/* Thin vertical guide line */}
              <div
                aria-hidden="true"
                className="w-px bg-white/15 shrink-0 mr-5 sm:mr-9 self-stretch"
              />

              <div className="flex-1 flex flex-col justify-between py-2">
                <div>
                  <LetterReveal
                    as="h2"
                    lines={DARK_LINES}
                    accessibleText="Practice with purpose. Review with context."
                    handleRef={darkHandleRef}
                    defaultFinalHex="#ffffff"
                    reducedMotion={reducedMotion}
                    className="font-display font-medium text-[34px] sm:text-[46px] lg:text-[56px] leading-[1.08] tracking-[-0.03em]"
                    style={{ textWrap: "balance" }}
                  />
                </div>

                <div>
                  <div className="h-px bg-white/15 my-8 md:my-11" />

                  <div
                    className={`transition-all duration-700 ease-[cubic-bezier(0.22,0.7,0.2,1)] ${
                      darkBodyVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
                    }`}
                  >
                    <h3 className="font-display text-[17px] font-medium tracking-[-0.01em] text-[#e9e5f4]">
                      Your learning workspace
                    </h3>

                    <p className="mt-3 max-w-[540px] text-[15.5px] sm:text-[16.5px] leading-[1.6] text-[#b4b1c7]">
                      Write, record, and revisit your work. Build your next study session from what
                      you learn.
                    </p>

                    <div className="mt-8">
                      <ActionPillButton
                        size="standard"
                        tone="light-on-dark"
                        label="Get started"
                        onClick={() => onOpenLogin()}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right column: 41.7% on desktop */}
            <div className="w-full lg:w-[41.7%] flex items-center justify-center overflow-hidden rounded-[24px] py-4 lg:py-0">
              <StudyIllustration imgWrapRef={illustrationRef} />
            </div>
          </div>
        </section>

        {/* DETAILED PRODUCT FEATURE SECTIONS */}
        <LandingFeaturesSection onOpenLogin={onOpenLogin} />
      </main>
    </div>
  );
};
