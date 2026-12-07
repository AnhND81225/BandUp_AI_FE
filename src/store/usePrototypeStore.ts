import { useState } from "react";
import { useAppStore } from "./useAppStore";
import { useSavedDraft } from "../hooks/useSavedDraft";
import {
  DEFAULT_ESSAY_V2,
  DEFAULT_WRITING_ISSUES,
  DEFAULT_CRITERIA_DETAILS,
  INITIAL_FLASHCARDS,
} from "../data/mockCurriculum";
import type { FlashcardItem } from "../types/bandup";
// Imported only by explicitly enabled development prototypes, never the production core store.
export function usePrototypeStore() {
  const app = useAppStore();
  const [flashcards, setFlashcards] = useState<FlashcardItem[]>(INITIAL_FLASHCARDS);
  const draft = useSavedDraft("bandup_draft_task2_v1", DEFAULT_ESSAY_V2);
  const [writingIssues, setWritingIssues] = useState(DEFAULT_WRITING_ISSUES);
  const [assessment, setAssessment] = useState({
    estimatedBand: "6.5",
    summary: "Demonstration feedback only.",
    criteria: DEFAULT_CRITERIA_DETAILS,
    essayText: DEFAULT_ESSAY_V2,
    title: "Prototype writing",
  });
  const saveFlashcard = (card: Omit<FlashcardItem, "id" | "interval">) => {
    if (flashcards.some((c) => c.word.toLowerCase() === card.word.toLowerCase())) return false;
    setFlashcards((rows) => [{ ...card, id: crypto.randomUUID(), interval: "Demo only" }, ...rows]);
    return true;
  };
  return {
    ...app,
    flashcards,
    saveFlashcard,
    essayDraft: draft.text,
    setEssayDraft: draft.setText,
    draftSaveStatus: draft.saveStatus,
    writingIssues,
    setWritingIssues,
    assessment,
    setAssessment,
  };
}
