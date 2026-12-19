import { Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";

// A local practice aid only. Timed exams use the server deadline.
export function PracticeTimer({ minutes, vi }: { minutes: number; vi: boolean }) {
  const [remaining, setRemaining] = useState(minutes * 60);
  const [deadline, setDeadline] = useState<number | null>(null);
  useEffect(() => {
    if (deadline === null) return;
    const id = window.setInterval(() => {
      const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(seconds);
      if (!seconds) setDeadline(null);
    }, 250);
    return () => window.clearInterval(id);
  }, [deadline]);
  if (!Number.isFinite(minutes) || minutes <= 0) return null;
  const Icon = deadline ? Pause : Play;
  return (
    <div className="inline-flex items-center gap-1 rounded-full bg-white ring-1 ring-[#0b1d3a]/8 pl-3 pr-1 text-[13px] tabular-nums">
      <span role="timer" aria-label={vi ? "Thời gian luyện viết" : "Writing practice timer"}>
        {String(Math.floor(remaining / 60)).padStart(2, "0")}:
        {String(remaining % 60).padStart(2, "0")}
      </span>
      <button
        type="button"
        className="cursor-pointer p-2"
        aria-label={vi ? "Bật hoặc tạm dừng đồng hồ" : "Toggle timer"}
        aria-pressed={!!deadline}
        disabled={remaining === 0}
        onClick={() => setDeadline(deadline ? null : Date.now() + remaining * 1000)}
      >
        <Icon size={15} />
      </button>
      <button
        type="button"
        className="cursor-pointer p-2"
        aria-label={vi ? "Đặt lại đồng hồ" : "Reset timer"}
        onClick={() => {
          setDeadline(null);
          setRemaining(minutes * 60);
        }}
      >
        <RotateCcw size={15} />
      </button>
    </div>
  );
}
