import { tr } from "../../i18n";
import { useState } from "react";
import type { Attempt } from "../../services/practice";
import { useAppStore } from "../../store/useAppStore";

export function Outline({ attempt, insert }: { attempt: Attempt; insert: (text: string) => void }) {
  const { selectedAIStudio } = useAppStore();
  const [notes, setNotes] = useState(["", "", ""]);
  const prompts =
    attempt.content.type === "WRITING_TASK_1"
      ? [
          "What does the task ask you to describe or communicate?",
          "Which details matter most?",
          "How will you group the supporting details?",
        ]
      : [
          "What position will you defend?",
          "What reason and concrete example support it?",
          "What alternative view will you address?",
        ];
  const block = notes
    .map((v) => v.trim())
    .filter(Boolean)
    .join("\n\n");
  return (
    <details open={selectedAIStudio === "Brainstorm Assistant"} className="mt-md">
      <summary className="font-semibold cursor-pointer">{tr("Brainstorm & outline")}</summary>
      <p className="text-sm my-sm">
        {tr("Notes stay here until you leave. Only text added to your draft will be saved.")}
      </p>
      {prompts.map((prompt, i) => (
        <label className="block my-md" key={prompt}>
          {prompt}
          <textarea
            className="ui-control w-full"
            rows={2}
            maxLength={800}
            value={notes[i]}
            onChange={(e) => setNotes(notes.map((v, j) => (j === i ? e.target.value : v)))}
          />
        </label>
      ))}
      <button
        type="button"
        className="ui-button"
        disabled={!block || block.length + attempt.text.length + 2 > 100000}
        onClick={() => insert(block)}
      >
        {tr("Append to draft")}
      </button>
    </details>
  );
}
