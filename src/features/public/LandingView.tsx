import { Mascot } from "../../components/common/Mascot";
import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { Lang, SkillId } from "../../data/studyCopy";
import { SKILL_META, UI, t } from "../../data/studyCopy";

import { DotArrowButton } from "../../components/common/DotArrowButton";
import { LetterReveal, type RevealSegment } from "./HeroLetters";
import { BrandMark } from "../../components/common/BrandMark";

interface LandingViewProps {
  lang: Lang;
  onNavigate: () => void;
  onLandingCtaChange: (visible: boolean) => void;
  scrollRefMap: React.MutableRefObject<Record<string, HTMLElement | null>>;
}

function clamp01(v: number) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function LandingView({
  lang,
  onNavigate,
  onLandingCtaChange,
  scrollRefMap,
}: LandingViewProps) {
  const [heroProgress, setHeroProgress] = useState(0);
  const [stmtProgress, setStmtProgress] = useState(0);
  const [stmtShift, setStmtShift] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setHeroProgress(1);
      return;
    }

    const start = performance.now();
    const duration = 1250;
    let raf = 0;

    const tick = (now: number) => {
      const p = clamp01((now - start) / duration);
      setHeroProgress(p);
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [lang]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const update = () => {
      const vh = Math.max(1, window.innerHeight);
      const q = window.scrollY / vh;

      if (prefersReduced) {
        setStmtProgress(1);
        setStmtShift(0);
        onLandingCtaChange(q > 0.7);
        return;
      }

      const s = clamp01((q - 0.55) / 0.65);
      setStmtShift(Math.round(0.16 * (1 - s) * (1 - s) * vh));
      const pStmt = clamp01((q - 0.52) / 1.45);
      setStmtProgress(pStmt);
      onLandingCtaChange(pStmt > 0.36);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      onLandingCtaChange(false);
    };
  }, [onLandingCtaChange]);

  const heroSegments = useMemo<RevealSegment[]>(
    () =>
      lang === "vi"
        ? [
            { text: "Học " },
            { text: "IELTS", highlight: true },
            { text: " dễ dàng hơn." },
            { text: "", br: true },
            { text: "Tiến bộ mỗi ngày." },
          ]
        : [
            { text: "Learn " },
            { text: "IELTS", highlight: true },
            { text: " with clarity." },
            { text: "", br: true },
            { text: "Progress every day." },
          ],
    [lang],
  );

  const stmtSegments = useMemo<RevealSegment[]>(
    () => [
      { text: t(UI.landing.stmtLine1, lang) },
      { text: "", br: true },
      { text: t(UI.landing.stmtLine2, lang) },
      { text: "", br: true },
      { text: t(UI.landing.stmtLine3, lang) },
    ],
    [lang],
  );

  const skillOrder: SkillId[] = ["listening", "reading", "writing", "speaking"];

  return (
    <div className="relative z-10">
      {/* Scene 1: Ultra-clean Hero with floating transparent 3D mascot */}
      <section className="relative flex min-h-screen items-center px-[var(--gut)] pb-12 pt-[108px]">
        <div className="grid w-full items-center gap-12 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-7">
            <h1 className="text-balance text-[clamp(38px,5vw,74px)] font-normal leading-[1.02] tracking-[-0.035em] text-[#0b1d3a]">
              <LetterReveal
                segments={heroSegments}
                progress={heroProgress}
                spread={0.35}
                ghostColor={[255, 255, 255]}
                accentColor={[63, 124, 255]}
                finalColor={[11, 29, 58]}
                highlightColor={[91, 124, 240]}
              />
            </h1>

            <div
              className="fade-up mt-10 flex flex-wrap items-center gap-6"
              style={{ "--d": "0.95s" } as React.CSSProperties}
            >
              <DotArrowButton size="lg" onClick={() => onNavigate()}>
                {t(UI.landing.ctaPrimary, lang)}
              </DotArrowButton>
              <button
                type="button"
                onClick={() =>
                  scrollRefMap.current["statement-section"]?.scrollIntoView({
                    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
                      ? "instant"
                      : "smooth",
                  })
                }
                className="cursor-pointer rounded-full bg-white/80 px-6 py-3.5 text-[15px] font-medium tracking-[-0.01em] text-[#0b1d3a] ring-1 ring-[#0b1d3a]/10 backdrop-blur-sm transition-colors hover:bg-white"
              >
                {t(UI.landing.ctaSecondary, lang)}
              </button>
            </div>
          </div>

          {/* Mascot floating naturally in the bowl-glow */}
          <div
            className="fade-up flex flex-col items-center lg:col-span-5 lg:items-end"
            style={{ "--d": "0.65s" } as React.CSSProperties}
          >
            <div className="flex w-full max-w-[400px] flex-col items-center">
              <Mascot
                variant="hero"
                autoCycle
                ariaLabel="BandUp AI 3D mascot"
                className="h-[320px] max-w-full w-[320px] sm:h-[370px] sm:w-[370px]"
              />
              <button
                type="button"
                onClick={() => onNavigate()}
                className="mt-4 inline-flex cursor-pointer items-center gap-2.5 rounded-full bg-white/92 px-5 py-2.5 text-[14px] font-medium tracking-[-0.01em] text-[#0b1d3a] shadow-[0_14px_36px_-18px_rgba(11,29,58,0.22)] ring-1 ring-[#0b1d3a]/6 backdrop-blur-md transition-transform duration-200 hover:-translate-y-0.5 tabular-nums"
              >
                <span>{t(UI.landing.mascotCaption, lang)}</span>
                <ArrowUpRight className="h-4 w-4 text-[#5b7cf0]" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Scene 2: Pinned 3-line Statement over sky-cyan flood */}
      <section
        id="statement-section"
        ref={(el) => {
          scrollRefMap.current["statement-section"] = el;
        }}
        className="relative -mt-[14vh] h-[220vh] pointer-events-none"
      >
        <div className="sticky top-0 flex h-screen items-center justify-center px-[var(--gut)]">
          <p
            className="text-balance max-w-[26ch] text-center text-[clamp(26px,3.4vw,52px)] font-normal leading-[1.12] tracking-[-0.032em] text-[#0b1d3a] will-change-transform sm:max-w-none"
            style={{ transform: `translateY(${stmtShift}px)` }}
          >
            <LetterReveal
              segments={stmtSegments}
              progress={stmtProgress}
              spread={0.18}
              ghostColor={[255, 255, 255]}
              accentColor={[63, 124, 255]}
              finalColor={[11, 29, 58]}
            />
          </p>
        </div>
      </section>

      {/* 4-Skill Showcase — floating transparent 3D objects on clean white cards */}
      <section
        id="skills-section"
        ref={(el) => {
          scrollRefMap.current["skills-section"] = el;
        }}
        className="relative z-10 px-[var(--gut)] pb-24 pt-10"
      >
        <div className="mx-auto max-w-[1320px]">
          <h2 className="mb-10 text-balance text-[clamp(30px,3.4vw,48px)] font-normal leading-[1.06] tracking-[-0.03em] text-[#0b1d3a]">
            {t(UI.landing.skillsHeading, lang)}
          </h2>

          <div className="grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {skillOrder.map((skill) => {
              const meta = SKILL_META[skill];
              const visualScale: Record<SkillId, string> = {
                listening: "scale-[0.94]",
                reading: "scale-[1.04]",
                writing: "scale-[1.0]",
                speaking: "scale-[0.94]",
              };
              return (
                <button
                  key={skill}
                  type="button"
                  onClick={() => onNavigate()}
                  className="group flex h-full cursor-pointer flex-col justify-between overflow-hidden rounded-[28px] bg-white p-5 text-left shadow-[0_18px_44px_-28px_rgba(11,29,58,0.18)] ring-1 ring-[#0b1d3a]/6 transition-transform duration-300 ease-out hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5b7cf0]"
                >
                  <div className="flex h-[196px] w-full shrink-0 items-center justify-center p-2 sm:h-[210px]">
                    <div
                      className={`flex h-full w-full items-center justify-center ${visualScale[skill]}`}
                    >
                      <img
                        src={`/study/skill_${skill}_cutout.png`}
                        alt={`${t(meta.name, lang)} 3D illustration`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-contain drop-shadow-[0_14px_20px_rgba(11,29,58,0.11)] transition-transform duration-500 ease-out group-hover:scale-[1.06]"
                      />
                    </div>
                  </div>
                  <div className="mt-auto flex items-center justify-between gap-2 pt-5">
                    <div>
                      <h3 className="text-[19px] font-medium tracking-[-0.02em] text-[#0b1d3a]">
                        {t(meta.name, lang)}
                      </h3>
                      <p className="mt-0.5 text-[12.5px] text-[#52627c] tabular-nums">
                        {t(meta.duration, lang)}
                      </p>
                    </div>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f1f5fb] text-[#0b1d3a] transition-colors duration-200 group-hover:bg-[#0b1d3a] group-hover:text-white">
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Clean minimal white footer directly after 4-skill grid */}
      <footer className="relative z-10 border-t border-[#0b1d3a]/8 bg-white px-[var(--gut)] py-7 text-[#0b1d3a]">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <BrandMark size={20} />
            <span className="text-[15px] font-medium tracking-[-0.02em]">BandUp AI</span>
          </div>
          <div className="flex items-center gap-6 text-[13.5px] text-[#52627c]">
            <button
              type="button"
              onClick={() => onNavigate()}
              className="cursor-pointer transition-colors hover:text-[#0b1d3a]"
            >
              {t(UI.nav.today, lang)}
            </button>
            <button
              type="button"
              onClick={() => onNavigate()}
              className="cursor-pointer transition-colors hover:text-[#0b1d3a]"
            >
              {t(UI.nav.practice, lang)}
            </button>
            <button
              type="button"
              onClick={() => onNavigate()}
              className="cursor-pointer transition-colors hover:text-[#0b1d3a]"
            >
              {t(UI.nav.review, lang)}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
