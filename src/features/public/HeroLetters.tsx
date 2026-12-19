import { Fragment, useMemo } from "react";

type RGB = [number, number, number];

export interface RevealSegment {
  text: string;
  highlight?: boolean;
  br?: boolean;
}

interface LetterRevealProps {
  segments: RevealSegment[];
  progress: number;
  spread?: number;
  ghostColor: RGB;
  accentColor: RGB;
  finalColor: RGB;
  highlightColor?: RGB;
  className?: string;
}

function clamp01(v: number) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function lerpRgb(a: RGB, b: RGB, t: number): RGB {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

export function LetterReveal({
  segments,
  progress,
  spread = 0.3,
  ghostColor,
  accentColor,
  finalColor,
  highlightColor = [91, 124, 240],
  className = "",
}: LetterRevealProps) {
  const tokens = useMemo(() => {
    const out: {
      kind: "word" | "space" | "br";
      highlight?: boolean;
      chars?: { ch: string; idx: number }[];
    }[] = [];
    let counter = 0;

    for (const seg of segments) {
      if (seg.br) {
        out.push({ kind: "br" });
        continue;
      }
      const parts = seg.text.split(/(\s+)/);
      for (const part of parts) {
        if (!part) continue;
        if (/^\s+$/.test(part)) {
          out.push({ kind: "space" });
        } else {
          const chars = Array.from(part).map((ch) => ({ ch, idx: counter++ }));
          out.push({ kind: "word", highlight: seg.highlight, chars });
        }
      }
    }

    return { items: out, total: Math.max(1, counter) };
  }, [segments]);

  const p = clamp01(progress);

  return (
    <span className={className}>
      {tokens.items.map((item, i) => {
        if (item.kind === "br") {
          return (
            <Fragment key={`br-${i}`}>
              <br className="hidden sm:inline" />
              <span className="sm:hidden"> </span>
            </Fragment>
          );
        }
        if (item.kind === "space") {
          return <Fragment key={`sp-${i}`}> </Fragment>;
        }
        return (
          <span key={`w-${i}`} className="inline-block whitespace-nowrap">
            {item.chars?.map(({ ch, idx }) => {
              const t = clamp01((p * (1 + spread) - idx / tokens.total) / spread);
              let opacity = 1;
              let blur = 0;
              let rgb: RGB = item.highlight ? highlightColor : finalColor;

              if (t <= 0) {
                opacity = 0;
                blur = 8;
                rgb = ghostColor;
              } else if (t < 0.35) {
                const k = t / 0.35;
                opacity = k;
                blur = 8 - 6.5 * k;
                rgb = ghostColor;
              } else if (t < 0.7) {
                const k = (t - 0.35) / 0.35;
                opacity = 1;
                blur = 1.5 - 1.5 * k;
                rgb = lerpRgb(ghostColor, accentColor, k);
              } else {
                const k = (t - 0.7) / 0.3;
                opacity = 1;
                blur = 0;
                rgb = lerpRgb(accentColor, item.highlight ? highlightColor : finalColor, k);
              }

              return (
                <span
                  key={idx}
                  style={{
                    color: `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${opacity.toFixed(3)})`,
                    filter: blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : "none",
                  }}
                >
                  {ch}
                </span>
              );
            })}
          </span>
        );
      })}
    </span>
  );
}
