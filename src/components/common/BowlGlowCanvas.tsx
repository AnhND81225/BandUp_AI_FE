import { useEffect, useRef } from "react";

interface BowlGlowCanvasProps {
  mode?: "scroll" | "static";
  className?: string;
}

const SCROLL_KEYS = [
  { q: 0, tip: 0.3, half: 0.34, soft: 0.22 },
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

const CORE = [143, 213, 241]; // #8fd5f1
const RIM = [210, 218, 255]; // #d2daff
const OUT = [255, 255, 255]; // #ffffff
const RND = 0.25;
const SEGMENTS = 48;

function clamp01(v: number) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(v: number) {
  const x = clamp01(v);
  return x * x * (3 - 2 * x);
}

function sampleKeys(q: number) {
  if (q <= SCROLL_KEYS[0].q) return SCROLL_KEYS[0];
  const last = SCROLL_KEYS[SCROLL_KEYS.length - 1];
  if (q >= last.q) return last;
  for (let i = 0; i < SCROLL_KEYS.length - 1; i++) {
    const a = SCROLL_KEYS[i];
    const b = SCROLL_KEYS[i + 1];
    if (q >= a.q && q <= b.q) {
      const f = (q - a.q) / (b.q - a.q);
      return {
        tip: a.tip + (b.tip - a.tip) * f,
        half: a.half + (b.half - a.half) * f,
        soft: a.soft + (b.soft - a.soft) * f,
      };
    }
  }
  return SCROLL_KEYS[0];
}

function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  let t = 0;
  if (lenSq > 0) {
    t = clamp01(((px - ax) * dx + (py - ay) * dy) / lenSq);
  }
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
}

export function BowlGlowCanvas({ mode = "scroll", className = "" }: BowlGlowCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 96;
    const H = 60;
    const img = ctx.createImageData(W, H);
    const data = img.data;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const cur = prefersReduced
      ? { tip: 0.3, half: 0.34, soft: 0.22 }
      : { tip: -0.3, half: 0.3, soft: 0.1 };
    const tgt = { tip: 0.3, half: 0.34, soft: 0.22 };

    const startTime = performance.now();
    const introDelay = 250;
    const introDur = 1050;

    const ptsX = new Float32Array(SEGMENTS + 1);
    const ptsY = new Float32Array(SEGMENTS + 1);

    let raf = 0;

    const drawFrame = (now: number) => {
      const elapsed = now - startTime;
      const aspect = window.innerWidth / Math.max(1, window.innerHeight);

      if (mode === "scroll") {
        const q = Math.max(0, window.scrollY / Math.max(1, window.innerHeight));
        const s = sampleKeys(q);
        tgt.tip = s.tip;
        tgt.half = s.half;
        tgt.soft = s.soft;
      } else {
        tgt.tip = 0.28;
        tgt.half = 0.34;
        tgt.soft = 0.24;
      }

      if (!prefersReduced && elapsed < introDelay + introDur) {
        if (elapsed <= introDelay) {
          cur.tip = -0.3;
          cur.half = 0.3;
          cur.soft = 0.1;
        } else {
          const k = smoothstep((elapsed - introDelay) / introDur);
          cur.tip = -0.3 + (tgt.tip - -0.3) * k;
          cur.half = 0.3 + (tgt.half - 0.3) * k;
          cur.soft = 0.1 + (tgt.soft - 0.1) * k;
        }
      } else if (prefersReduced) {
        cur.tip = tgt.tip;
        cur.half = tgt.half;
        cur.soft = tgt.soft;
      } else {
        cur.tip += (tgt.tip - cur.tip) * 0.12;
        cur.half += (tgt.half - cur.half) * 0.12;
        cur.soft += (tgt.soft - cur.soft) * 0.12;
      }

      const driftTip = prefersReduced ? 0 : Math.sin(now * 0.00033 + 1.3) * 0.02;
      const driftHalf = prefersReduced ? 0 : Math.sin(now * 0.0005) * 0.015;
      const tip = cur.tip + driftTip;
      const half = cur.half + driftHalf;
      const soft = Math.max(0.06, cur.soft);

      // Build polyline curve for the bowl wall
      if (tip > -0.25) {
        const yMin = -0.3;
        const ySpan = Math.max(0.05, tip - yMin);
        for (let i = 0; i <= SEGMENTS; i++) {
          const yy = yMin + (ySpan * i) / SEGMENTS;
          const ratio = tip > -0.29 ? Math.max(0, 1 - yy / Math.max(0.05, tip)) : 0;
          ptsX[i] = half * aspect * Math.pow(ratio, 0.72);
          ptsY[i] = yy;
        }
      }

      let idx = 0;
      for (let y = 0; y < H; y++) {
        const py = (y + 0.5) / H;
        for (let x = 0; x < W; x++) {
          let r = OUT[0];
          let gCol = OUT[1];
          let b = OUT[2];

          if (tip > -0.25) {
            const px = Math.abs((x + 0.5) / W - 0.5) * aspect;
            let minD = 999;
            for (let i = 0; i < SEGMENTS; i++) {
              const d = distToSegment(px, py, ptsX[i], ptsY[i], ptsX[i + 1], ptsY[i + 1]);
              if (d < minD) minD = d;
            }

            const wallAtY =
              py < tip
                ? half * aspect * Math.pow(Math.max(0, 1 - py / Math.max(0.05, tip)), 0.72)
                : -1;
            const inside = py < tip && px < wallAtY;
            const sd = (inside ? -minD : minD) - RND;
            const g = 1 - smoothstep((sd + soft) / (2 * soft));

            if (g > 0.001) {
              if (g < 0.38) {
                const k = smoothstep(g / 0.38);
                r = OUT[0] + (RIM[0] - OUT[0]) * k;
                gCol = OUT[1] + (RIM[1] - OUT[1]) * k;
                b = OUT[2] + (RIM[2] - OUT[2]) * k;
              } else {
                const k = smoothstep((g - 0.38) / 0.62);
                r = RIM[0] + (CORE[0] - RIM[0]) * k;
                gCol = RIM[1] + (CORE[1] - RIM[1]) * k;
                b = RIM[2] + (CORE[2] - RIM[2]) * k;
              }
            }
          }

          data[idx++] = r;
          data[idx++] = gCol;
          data[idx++] = b;
          data[idx++] = 255;
        }
      }

      ctx.putImageData(img, 0, 0);
      if (!prefersReduced) raf = requestAnimationFrame(drawFrame);
    };

    raf = requestAnimationFrame(drawFrame);
    const refresh = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(drawFrame);
    };
    if (prefersReduced) {
      window.addEventListener("resize", refresh);
      if (mode === "scroll") window.addEventListener("scroll", refresh, { passive: true });
    }
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", refresh);
      window.removeEventListener("scroll", refresh);
    };
  }, [mode]);

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-0 bg-white ${className}`}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} width={96} height={60} className="block h-full w-full" />
    </div>
  );
}
