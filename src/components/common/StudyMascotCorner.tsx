import { Mascot as Mascot3D } from "./Mascot";
import type { MascotEmotion } from "./Mascot3D";

interface StudyMascotCornerProps {
  emotion: MascotEmotion;
  ariaLabel?: string;
}

export function StudyMascotCorner({
  emotion,
  ariaLabel = "BandUp AI mascot",
}: StudyMascotCornerProps) {
  const ringClass =
    emotion === "celebrate" || emotion === "happy"
      ? "ring-[#0d9488]/30 shadow-[0_18px_38px_-18px_rgba(13,148,136,0.34)]"
      : emotion === "sad"
        ? "ring-[#5b7cf0]/28 shadow-[0_18px_38px_-18px_rgba(91,124,240,0.28)]"
        : "ring-[#0b1d3a]/10 shadow-[0_18px_38px_-20px_rgba(11,29,58,0.22)]";

  return (
    <div
      className={`fixed bottom-5 right-5 z-30 flex h-[74px] w-[74px] items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-white via-[#f5faff] to-[#eaf3ff] ring-1 transition-shadow duration-300 sm:bottom-6 sm:right-6 sm:h-[88px] sm:w-[88px] ${ringClass}`}
    >
      <Mascot3D
        variant="avatar"
        emotion={emotion}
        autoCycle={false}
        ariaLabel={ariaLabel}
        className="h-full w-full"
      />
    </div>
  );
}
