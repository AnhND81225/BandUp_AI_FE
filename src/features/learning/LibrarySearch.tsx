import { Search } from "lucide-react";
import { useAppStore } from "../../store/useAppStore";
import "./library.css";
export function LibrarySearch({
  value,
  onChange,
  disabled = false,
}: {
  value: string;
  onChange: (s: string) => void;
  disabled?: boolean;
}) {
  const { vietnamese: vi } = useAppStore();
  const label = vi ? "Tìm theo tên hoặc chủ đề" : "Search by title or topic";
  return (
    <label className="library-search">
      <Search size={17} aria-hidden />
      <input
        aria-label={label}
        type="search"
        placeholder={label}
        maxLength={100}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
