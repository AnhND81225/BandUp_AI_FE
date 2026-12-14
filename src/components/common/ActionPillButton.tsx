import type { ButtonHTMLAttributes, ReactNode } from "react";

type Props = {
  label?: string;
  children?: ReactNode;
  size?: "standard" | "hero";
  tone?: "dark" | "light-on-dark" | "secondary" | "danger";
  className?: string;
  "aria-label"?: string;
} & (
  | { href: string; disabled?: never; loading?: never; type?: never; onClick?: never }
  | {
      href?: never;
      loading?: boolean;
      disabled?: boolean;
      type?: ButtonHTMLAttributes<HTMLButtonElement>["type"];
      onClick?: ButtonHTMLAttributes<HTMLButtonElement>["onClick"];
    }
);

export function ActionPillButton({
  label,
  children,
  href,
  type = "button",
  onClick,
  size = "standard",
  tone = "dark",
  className = "",
  disabled = false,
  loading = false,
  "aria-label": ariaLabel,
}: Props) {
  const isHero = size === "hero";
  const primary = tone === "dark" || tone === "light-on-dark";
  const classes = `action-pill-btn action-pill-${size} action-pill-${tone} ${className}`;
  const inactive = disabled || loading;
  const content = (
    <>
      <span>{label ?? children}</span>
      {primary && (
        <span
          aria-hidden="true"
          className={`relative flex items-center justify-center shrink-0 ${
            isHero ? "w-12 h-12" : "w-8 h-8"
          }`}
        >
          <span
            className={`rounded-full bg-[var(--brand-mint)] flex items-center justify-center ${
              inactive ? "w-2.5 h-2.5 opacity-60" : "action-pill-dot"
            }`}
          >
            {!inactive && (
              <svg
                viewBox="0 0 16 16"
                fill="none"
                className={`action-pill-chevron text-[#19191d] ${isHero ? "w-4 h-4" : "w-3.5 h-3.5"}`}
              >
                <path
                  d="M6 3.5L10.5 8L6 12.5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </span>
        </span>
      )}
    </>
  );
  if (href !== undefined)
    return (
      <a className={classes} aria-label={ariaLabel} href={href}>
        {content}
      </a>
    );
  return (
    <button
      type={type}
      className={classes}
      onClick={onClick}
      disabled={inactive}
      aria-busy={loading || undefined}
      aria-label={ariaLabel}
    >
      {content}
    </button>
  );
}
