import { useAppStore } from "../../store/useAppStore";
import "./writing.css";

export function WritingModes({
  feedback = false,
  onSwitch,
  disabled = false,
}: {
  feedback?: boolean;
  onSwitch: () => void;
  disabled?: boolean;
}) {
  const { vietnamese: vi } = useAppStore();
  return (
    <div role="group" aria-label={vi ? "Chế độ viết" : "Writing mode"} className="writing-modes">
      {[vi ? "Soạn bài" : "Draft", vi ? "Sửa lỗi" : "Feedback"].map((label, index) => {
        const active = feedback === (index === 1);
        return (
          <button
            type="button"
            key={label}
            aria-pressed={active}
            disabled={disabled && !active}
            onClick={active ? undefined : onSwitch}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
