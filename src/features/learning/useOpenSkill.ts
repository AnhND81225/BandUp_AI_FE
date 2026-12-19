import { useAppStore } from "../../store/useAppStore";
import type { SkillId } from "../../data/studyCopy";
export function useOpenSkill() {
  const { navigate, setListeningStartMode, setSelectedAIStudio } = useAppStore();
  return (skill: SkillId) => {
    switch (skill) {
      case "reading":
        return navigate("reading-studio");
      case "listening":
        setListeningStartMode("quiz");
        return navigate("listening-studio");
      case "speaking":
        setSelectedAIStudio("Speaking Examiner");
        return navigate("speaking-studio");
      case "writing": {
        const library = document.getElementById("writing-library");
        if (library) library.focus();
        else navigate("learning-hub");
      }
    }
  };
}
