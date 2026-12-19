import { useAppStore } from "../../store/useAppStore";
import type { SkillId } from "../../data/studyCopy";
export function useOpenSkill() {
  const { navigate, setListeningStartMode, setSelectedAIStudio } = useAppStore();
  return (skill: SkillId | "all") => {
    switch (skill) {
      case "all":
        return navigate("learning-hub");
      case "reading":
        return navigate("reading-studio");
      case "listening":
        setListeningStartMode("quiz");
        return navigate("listening-studio");
      case "speaking":
        setSelectedAIStudio("Speaking Examiner");
        return navigate("speaking-studio");
      case "writing":
        return navigate("learning-hub", { skill: "writing" });
    }
  };
}
