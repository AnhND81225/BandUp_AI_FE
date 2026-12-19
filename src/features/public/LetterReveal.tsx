import { tr } from "../../i18n";
import React from "react";

export interface TextLineSegment {
  text: string;
  finalColor?: string;
}

export interface LetterRevealHandle {
  spans: (HTMLSpanElement | null)[];
  finalColors: string[];
  totalCount: number;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function lerpRgbString(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): string {
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

export interface RevealColorConfig {
  ghostHex: string;
  accentHex: string;
  defaultFinalHex: string;
}

/**
 * Updates character span styles imperatively from animation progress (0..1)
 * without triggering React re-renders on every frame.
 */
export function applyLetterReveal(
  handle: LetterRevealHandle,
  progress: number,
  spread: number,
  colors: RevealColorConfig,
): void {
  const { spans, finalColors, totalCount } = handle;
  if (totalCount === 0) return;

  const ghostRgb = hexToRgb(colors.ghostHex);
  const accentRgb = hexToRgb(colors.accentHex);

  for (let i = 0; i < totalCount; i++) {
    const el = spans[i];
    if (!el) continue;

    const t = clamp01((progress * (1 + spread) - i / totalCount) / spread);

    if (t <= 0) {
      el.style.opacity = "0";
      el.style.filter = "blur(8px)";
      el.style.color = colors.ghostHex;
    } else if (t <= 0.35) {
      const u = t / 0.35;
      const blur = 8 - 6.5 * u;
      el.style.opacity = u.toFixed(3);
      el.style.filter = `blur(${blur.toFixed(2)}px)`;
      el.style.color = colors.ghostHex;
    } else if (t <= 0.7) {
      const u = (t - 0.35) / 0.35;
      const blur = 1.5 * (1 - u);
      el.style.opacity = "1";
      el.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : "none";
      el.style.color = lerpRgbString(ghostRgb, accentRgb, u);
    } else if (t < 1) {
      const u = (t - 0.7) / 0.3;
      const finalHex = finalColors[i] || colors.defaultFinalHex;
      const finalRgb = hexToRgb(finalHex);
      el.style.opacity = "1";
      el.style.filter = "none";
      el.style.color = lerpRgbString(accentRgb, finalRgb, u);
    } else {
      el.style.opacity = "1";
      el.style.filter = "none";
      el.style.color = finalColors[i] || colors.defaultFinalHex;
    }
  }
}

interface LetterRevealProps {
  lines: TextLineSegment[][];
  accessibleText: string;
  handleRef: React.MutableRefObject<LetterRevealHandle>;
  defaultFinalHex: string;
  reducedMotion: boolean;
  className?: string;
  as?: "h1" | "h2" | "p";
  style?: React.CSSProperties;
}

export const LetterReveal: React.FC<LetterRevealProps> = ({
  lines,
  accessibleText,
  handleRef,
  defaultFinalHex,
  reducedMotion,
  className = "",
  as: Tag = "h2",
  style,
}) => {
  // Reset handle metadata on render; span refs populate sequentially
  const finalColors: string[] = [];
  let charCounter = 0;

  const renderedLines = lines.map((segments, lineIdx) => {
    // Tokenize segments into words and spaces while keeping segment finalColor
    const tokens: { chars: { ch: string; color: string }[]; isSpace: boolean }[] = [];

    segments.forEach((seg) => {
      const segColor = seg.finalColor ?? defaultFinalHex;
      // Split keeping whitespace chunks separate
      const parts = tr(seg.text).split(/(\s+)/);
      parts.forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          tokens.push({ chars: [{ ch: " ", color: segColor }], isSpace: true });
        } else {
          tokens.push({
            isSpace: false,
            chars: Array.from(part).map((ch) => ({ ch, color: segColor })),
          });
        }
      });
    });

    return (
      <React.Fragment key={lineIdx}>
        {tokens.map((token, tokIdx) => {
          if (token.isSpace) {
            return <React.Fragment key={`sp-${lineIdx}-${tokIdx}`}> </React.Fragment>;
          }
          return (
            <span key={`w-${lineIdx}-${tokIdx}`} className="inline-block whitespace-nowrap">
              {token.chars.map((item, cIdx) => {
                const idx = charCounter++;
                finalColors[idx] = item.color;
                return (
                  <span
                    key={`c-${idx}`}
                    ref={(el) => {
                      handleRef.current.spans[idx] = el;
                    }}
                    style={
                      reducedMotion ? { color: item.color, opacity: 1 } : { color: item.color }
                    }
                    className="inline-block will-change-[opacity,filter]"
                  >
                    {item.ch}
                  </span>
                );
              })}
            </span>
          );
        })}
        {lineIdx < lines.length - 1 && <br />}
      </React.Fragment>
    );
  });

  handleRef.current.finalColors = finalColors;
  handleRef.current.totalCount = charCounter;

  return (
    <Tag className={className} style={style}>
      <span className="sr-only">{accessibleText}</span>
      <span aria-hidden="true">{renderedLines}</span>
    </Tag>
  );
};
