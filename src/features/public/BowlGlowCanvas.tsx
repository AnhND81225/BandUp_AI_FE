import React, { useEffect, useRef } from "react";

interface BowlGlowCanvasProps {
  reducedMotion: boolean;
}

interface Keyframe {
  q: number;
  tip: number;
  half: number;
  soft: number;
}

const KEYFRAMES: Keyframe[] = [
  { q: 0.0, tip: 0.3, half: 0.34, soft: 0.22 },
  { q: 0.03, tip: 0.45, half: 0.38, soft: 0.26 },
  { q: 0.08, tip: 0.65, half: 0.38, soft: 0.22 },
  { q: 0.18, tip: 0.8, half: 0.38, soft: 0.22 },
  { q: 0.4, tip: 0.95, half: 0.38, soft: 0.19 },
  { q: 0.66, tip: 1.05, half: 0.46, soft: 0.16 },
  { q: 0.87, tip: 1.05, half: 0.66, soft: 0.13 },
  { q: 1.15, tip: 1.1, half: 0.9, soft: 0.1 },
  { q: 1.43, tip: 1.3, half: 1.6, soft: 0.1 },
  { q: 1.8, tip: 2.4, half: 3.0, soft: 0.1 },
];

const CANVAS_W = 96;
const CANVAS_H = 60;
const POLYLINE_POINTS = 48;

// Palette colors in RGB
const OUTER_RGB: [number, number, number] = [242, 242, 248]; // #f2f2f8
const LILAC_RGB: [number, number, number] = [233, 229, 244]; // #e9e5f4
const BLUE_RGB: [number, number, number] = [217, 228, 250]; // #d9e4fa

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function interpolateKeyframes(q: number): { tip: number; half: number; soft: number } {
  if (q <= KEYFRAMES[0].q) {
    return { tip: KEYFRAMES[0].tip, half: KEYFRAMES[0].half, soft: KEYFRAMES[0].soft };
  }
  const last = KEYFRAMES[KEYFRAMES.length - 1];
  if (q >= last.q) {
    return { tip: last.tip, half: last.half, soft: last.soft };
  }
  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    const a = KEYFRAMES[i];
    const b = KEYFRAMES[i + 1];
    if (q >= a.q && q <= b.q) {
      const t = (q - a.q) / (b.q - a.q);
      return {
        tip: a.tip + (b.tip - a.tip) * t,
        half: a.half + (b.half - a.half) * t,
        soft: a.soft + (b.soft - a.soft) * t,
      };
    }
  }
  return { tip: last.tip, half: last.half, soft: last.soft };
}

function distToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 1e-10) {
    return Math.hypot(px - ax, py - ay);
  }
  let t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
}

export const BowlGlowCanvas: React.FC<BowlGlowCanvasProps> = ({ reducedMotion }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext("2d", { alpha: false });
    } catch {
      return;
    }
    if (!ctx) return;

    const imgData = ctx.createImageData(CANVAS_W, CANVAS_H);
    const data = imgData.data;

    // Preallocated polyline coordinates
    const polyX = new Float64Array(POLYLINE_POINTS);
    const polyY = new Float64Array(POLYLINE_POINTS);

    const drawFrame = (tip: number, half: number, soft: number, aspect: number) => {
      const safeDenom = Math.max(tip, 0.3);
      const safeSoft = Math.max(soft, 0.02);
      const safeAspect = clamp(aspect, 0.4, 3.2);
      const span = Math.max(0, tip + 0.3);
      const hasSegments = span > 1e-4;

      if (hasSegments) {
        for (let i = 0; i < POLYLINE_POINTS; i++) {
          const u = i / (POLYLINE_POINTS - 1);
          const yy = -0.3 + u * span;
          const ratio = clamp((tip - yy) / safeDenom, 0, 4);
          polyX[i] = half * safeAspect * Math.pow(ratio, 0.72);
          polyY[i] = yy;
        }
      }

      const topEdgeX = hasSegments ? polyX[0] : 0;

      for (let y = 0; y < CANVAS_H; y++) {
        const py = (y + 0.5) / CANVAS_H;
        const isBelowTip = py > tip;
        let edgeAtPy = 0;
        if (!isBelowTip && hasSegments) {
          if (py <= -0.3) {
            edgeAtPy = topEdgeX;
          } else {
            const ratio = clamp((tip - py) / safeDenom, 0, 4);
            edgeAtPy = half * safeAspect * Math.pow(ratio, 0.72);
          }
        }

        for (let x = 0; x < CANVAS_W; x++) {
          const px = Math.abs((x + 0.5) / CANVAS_W - 0.5) * safeAspect;

          let minDist = Infinity;
          if (!hasSegments) {
            minDist = Math.hypot(px, py + 0.3);
          } else {
            for (let i = 0; i < POLYLINE_POINTS - 1; i++) {
              const d = distToSegment(px, py, polyX[i], polyY[i], polyX[i + 1], polyY[i + 1]);
              if (d < minDist) minDist = d;
            }
          }

          const isInside = hasSegments && !isBelowTip && px < edgeAtPy;
          const signedDistance = (isInside ? -minDist : minDist) - 0.25;
          const g = 1 - smoothstep(0, 1, (signedDistance + safeSoft) / (2 * safeSoft));

          let r: number;
          let gr: number;
          let b: number;

          if (g < 0.38) {
            const t = g / 0.38;
            r = OUTER_RGB[0] + (LILAC_RGB[0] - OUTER_RGB[0]) * t;
            gr = OUTER_RGB[1] + (LILAC_RGB[1] - OUTER_RGB[1]) * t;
            b = OUTER_RGB[2] + (LILAC_RGB[2] - OUTER_RGB[2]) * t;
          } else {
            const t = (g - 0.38) / 0.62;
            r = LILAC_RGB[0] + (BLUE_RGB[0] - LILAC_RGB[0]) * t;
            gr = LILAC_RGB[1] + (BLUE_RGB[1] - LILAC_RGB[1]) * t;
            b = LILAC_RGB[2] + (BLUE_RGB[2] - LILAC_RGB[2]) * t;
          }

          const idx = (y * CANVAS_W + x) * 4;
          data[idx] = Math.round(r);
          data[idx + 1] = Math.round(gr);
          data[idx + 2] = Math.round(b);
          data[idx + 3] = 255;
        }
      }

      ctx!.putImageData(imgData, 0, 0);
    };

    const getAspect = () => window.innerWidth / Math.max(window.innerHeight, 1);

    if (reducedMotion) {
      drawFrame(0.3, 0.34, 0.22, getAspect());
      const handleResize = () => {
        drawFrame(0.3, 0.34, 0.22, getAspect());
      };
      window.addEventListener("resize", handleResize, { passive: true });
      return () => {
        window.removeEventListener("resize", handleResize);
      };
    }

    // Animated mode
    const introStart = { tip: -0.3, half: 0.3, soft: 0.1 };
    const current = { tip: introStart.tip, half: introStart.half, soft: introStart.soft };
    const startTime = performance.now();
    let lastTime = startTime;
    let rafId = 0;
    let isRunning = false;

    const tick = (now: number) => {
      if (document.hidden) {
        isRunning = false;
        return;
      }

      const elapsed = now - startTime;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const vh = Math.max(window.innerHeight, 1);
      const q = Math.max(0, window.scrollY / vh);
      const target = interpolateKeyframes(q);

      if (elapsed < 250) {
        current.tip = introStart.tip;
        current.half = introStart.half;
        current.soft = introStart.soft;
      } else if (elapsed < 1300) {
        const p = clamp((elapsed - 250) / 1050, 0, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        current.tip = introStart.tip + (target.tip - introStart.tip) * eased;
        current.half = introStart.half + (target.half - introStart.half) * eased;
        current.soft = introStart.soft + (target.soft - introStart.soft) * eased;
      } else {
        const alpha = 1 - Math.pow(1 - 0.12, dt * 60);
        current.tip += (target.tip - current.tip) * alpha;
        current.half += (target.half - current.half) * alpha;
        current.soft += (target.soft - current.soft) * alpha;
      }

      // Subtle idle breathing
      const breathWeight = clamp((elapsed - 250) / 1050, 0, 1);
      const renderTip = current.tip + Math.sin(now * 0.00033 + 1.3) * 0.02 * breathWeight;
      const renderHalf = current.half + Math.sin(now * 0.0005) * 0.015 * breathWeight;

      drawFrame(renderTip, renderHalf, current.soft, getAspect());
      if (q > 3.8) {
        isRunning = false;
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!isRunning && !document.hidden && window.scrollY < window.innerHeight * 3.8) {
        isRunning = true;
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) window.cancelAnimationFrame(rafId);
        isRunning = false;
      } else {
        startLoop();
      }
    };

    startLoop();
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("scroll", startLoop, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("scroll", startLoop);
    };
  }, [reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_W}
      height={CANVAS_H}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-0 block"
    />
  );
};
