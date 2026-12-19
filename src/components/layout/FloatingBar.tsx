import type { ReactNode } from "react";

// Keep navigation independent of learner state for public and admin-only sessions.
export function FloatingBar({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <header className={`halden-nav floating-study-nav ${className}`}>{children}</header>;
}
