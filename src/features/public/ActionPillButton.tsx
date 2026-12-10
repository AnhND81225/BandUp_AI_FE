import React from "react";

interface ActionPillButtonProps {
  label: string;
  onClick?: () => void;
  size?: "standard" | "hero";
  tone?: "dark" | "light-on-dark";
  className?: string;
  ariaLabel?: string;
  disabled?: boolean;
}

export const ActionPillButton: React.FC<ActionPillButtonProps> = ({
  label,
  onClick,
  size = "standard",
  tone = "dark",
  className = "",
  ariaLabel,
  disabled = false,
}) => {
  const isHero = size === "hero";
  const sizeClass = isHero
    ? "action-pill-hero pl-7 pr-2.5 text-[16px]"
    : "action-pill-standard pl-5 pr-2 text-[14px]";

  const toneClass = disabled
    ? "bg-[#19191d]/45 text-white/85 cursor-not-allowed"
    : tone === "light-on-dark"
      ? "bg-[#24203d] text-white border border-white/15 hover:bg-[#2c2749] cursor-pointer"
      : "bg-[#19191d] text-white hover:bg-[#26262d] cursor-pointer";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel ?? label}
      className={`action-pill-btn group inline-flex items-center justify-between gap-4 rounded-full font-medium tracking-[-0.01em] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#6b55cd] ${sizeClass} ${toneClass} ${className}`}
    >
      <span className="whitespace-nowrap">{label}</span>
      <span
        aria-hidden="true"
        className={`relative flex items-center justify-center shrink-0 ${
          isHero ? "w-12 h-12" : "w-8 h-8"
        }`}
      >
        <span
          className={`rounded-full bg-[#2fe0d0] flex items-center justify-center ${
            disabled ? "w-2.5 h-2.5 opacity-60" : "action-pill-dot"
          }`}
        >
          {!disabled && (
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
    </button>
  );
};
