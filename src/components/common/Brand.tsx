export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <span className="brand-wordmark">
      <span aria-hidden="true">↗</span>
      {!compact && <span>BandUp AI</span>}
    </span>
  );
}
