import { useEffect, useRef, useState } from "react";

interface RippleInstance {
  id: number;
  boxTop: number;
  boxLeft: number;
  boxWidth: number;
  boxHeight: number;
  borderRadius: string;
  x: number;
  y: number;
  diameter: number;
  color: string;
}

function pickRippleColor(el: HTMLElement): string {
  const bg = window.getComputedStyle(el).backgroundColor;
  const match = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (match) {
    const r = Number(match[1]);
    const g = Number(match[2]);
    const b = Number(match[3]);
    const a = match[4] !== undefined ? Number(match[4]) : 1;
    // Relative luminance check for dark/saturated backgrounds (e.g., bg-primary)
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    if (a > 0.4 && luminance < 0.55) {
      return "rgba(255, 255, 255, 0.34)";
    }
  }
  if (el.className.includes("ai-container")) {
    return "rgba(139, 92, 246, 0.22)";
  }
  return "rgba(79, 70, 229, 0.18)";
}

export function ClickEffectLayer() {
  const [ripples, setRipples] = useState<RippleInstance[]>([]);
  const nextId = useRef(1);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const prefersReducedMotion = () =>
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    const spawnRipple = (target: HTMLElement, clientX?: number, clientY?: number) => {
      if (prefersReducedMotion()) return;
      const rect = target.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const x =
        typeof clientX === "number" ? clientX - rect.left : rect.width / 2;
      const y =
        typeof clientY === "number" ? clientY - rect.top : rect.height / 2;

      const maxDistX = Math.max(x, rect.width - x);
      const maxDistY = Math.max(y, rect.height - y);
      const diameter = Math.max(36, Math.ceil(Math.hypot(maxDistX, maxDistY) * 2));

      const style = window.getComputedStyle(target);
      const id = nextId.current++;

      const instance: RippleInstance = {
        id,
        boxTop: rect.top,
        boxLeft: rect.left,
        boxWidth: rect.width,
        boxHeight: rect.height,
        borderRadius: style.borderRadius || "8px",
        x,
        y,
        diameter,
        color: pickRippleColor(target),
      };

      setRipples((prev) => [...prev.slice(-8), instance]);

      const timer = window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 480);
      timers.current.push(timer);
    };

    const findInteractive = (node: EventTarget | null): HTMLElement | null => {
      if (!(node instanceof Element)) return null;
      const el = node.closest(
        'button:not(:disabled), [role="button"]:not([aria-disabled="true"]), [role="tab"]:not(:disabled), a[href]'
      );
      if (!(el instanceof HTMLElement)) return null;
      if (el.hasAttribute("data-no-ripple")) return null;
      return el;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      const target = findInteractive(e.target);
      if (!target) return;
      spawnRipple(target, e.clientX, e.clientY);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const target = findInteractive(e.target);
      if (!target) return;
      spawnRipple(target);
    };

    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("keydown", onKeyDown, { passive: true });

    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [];
    };
  }, []);

  if (ripples.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      {ripples.map((r) => (
        <div
          key={r.id}
          style={{
            position: "fixed",
            top: r.boxTop,
            left: r.boxLeft,
            width: r.boxWidth,
            height: r.boxHeight,
            borderRadius: r.borderRadius,
            overflow: "hidden",
          }}
        >
          <span
            className="bandup-ripple-circle block rounded-full"
            style={{
              position: "absolute",
              left: r.x,
              top: r.y,
              width: r.diameter,
              height: r.diameter,
              backgroundColor: r.color,
            }}
          />
        </div>
      ))}
    </div>
  );
}
