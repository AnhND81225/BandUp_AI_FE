import type { ButtonHTMLAttributes, ReactNode } from "react";

interface DotArrowButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  size?: "sm" | "lg";
  variant?: "dark" | "light";
  labelClassName?: string;
}

export function DotArrowButton({
  children,
  size = "sm",
  variant = "dark",
  className = "",
  labelClassName = "",
  ...props
}: DotArrowButtonProps) {
  return (
    <button
      type={props.type ?? "button"}
      className={`halden-btn ${size === "lg" ? "lg" : ""} ${variant === "light" ? "light" : ""} ${className}`}
      {...props}
    >
      <span className={`btn-lbl whitespace-nowrap ${labelClassName}`}>{children}</span>
      <span className="halden-btn-dot" aria-hidden="true">
        <svg viewBox="0 0 12 12" fill="none">
          <path
            d="M4.5 2.5 8 6l-3.5 3.5"
            stroke="#0b1d3a"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </button>
  );
}
