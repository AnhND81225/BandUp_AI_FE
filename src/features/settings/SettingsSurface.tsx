import { useLayoutEffect, useRef, type ReactNode } from "react";

export function SettingsSurface({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const element = ref.current!;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (preference.matches || !("IntersectionObserver" in window)) return;
    // ponytail: native one-shot reveal; no animation runtime or scroll listener.
    const reveal = () => {
      element.classList.remove("settings-reveal-pending");
      observer.disconnect();
    };
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) reveal();
      },
      { threshold: 0.06 },
    );
    element.classList.add("settings-reveal-pending");
    observer.observe(element);
    element.addEventListener("focusin", reveal);
    preference.addEventListener("change", reveal);
    return () => {
      observer.disconnect();
      element.removeEventListener("focusin", reveal);
      preference.removeEventListener("change", reveal);
      element.classList.remove("settings-reveal-pending");
    };
  }, []);
  return (
    <section ref={ref} className="settings-surface">
      <div className="settings-surface-core">{children}</div>
    </section>
  );
}

export function SettingsArrow() {
  return (
    <span className="settings-arrow" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M5 12h14m-6-6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
