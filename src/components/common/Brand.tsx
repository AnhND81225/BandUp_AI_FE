import { BrandMark } from "./BrandMark";
export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <span className="brand-wordmark">
      <BrandMark />
      {!compact && <span>BandUp AI</span>}
    </span>
  );
}
