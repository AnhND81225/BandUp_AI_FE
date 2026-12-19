import { ArrowLeft } from "lucide-react";
import { useAppStore } from "../../store/useAppStore";

export function StudioHeading({ title, subtitle }: { title: string; subtitle: string }) {
  const { navigate, vietnamese } = useAppStore();
  return (
    <div className="studio-heading">
      <button
        className="studio-back"
        type="button"
        onClick={() => navigate("learning-hub")}
        aria-label={vietnamese ? "Quay lại luyện tập" : "Back to practice"}
      >
        <ArrowLeft size={17} />
      </button>
      <div>
        <p>{subtitle}</p>
        <h1>{title}</h1>
      </div>
    </div>
  );
}
