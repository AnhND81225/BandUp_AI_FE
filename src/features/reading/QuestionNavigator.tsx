import { ArrowDown, Check, Minus, X } from "lucide-react";
import "./questions.css";

type QuestionState = "answered" | "unanswered" | "correct" | "incorrect" | "skipped";
export function QuestionNavigator({
  questions,
  answers,
  reviews,
  jump,
  vi,
}: {
  questions: { id: string }[];
  answers: Record<string, number>;
  reviews?: { questionId: string; correct: boolean; answered: boolean }[];
  jump: (index: number) => void;
  vi: boolean;
}) {
  const names: Record<QuestionState, string> = vi
    ? {
        answered: "Đã chọn",
        unanswered: "Chưa chọn",
        correct: "Đúng",
        incorrect: "Sai",
        skipped: "Bỏ qua",
      }
    : {
        answered: "Answered",
        unanswered: "Unanswered",
        correct: "Correct",
        incorrect: "Incorrect",
        skipped: "Skipped",
      };
  const states = questions.map(({ id }): QuestionState => {
    const review = reviews?.find((r) => r.questionId === id);
    if (review) return !review.answered ? "skipped" : review.correct ? "correct" : "incorrect";
    return Object.hasOwn(answers, id) ? "answered" : "unanswered";
  });
  const pending = states.flatMap((state, i) =>
    ["unanswered", "incorrect", "skipped"].includes(state) ? [i] : [],
  );
  return (
    <nav className="question-nav" aria-label={vi ? "Đi tới câu hỏi" : "Question navigation"}>
      <div className="question-numbers">
        {states.map((state, i) => {
          const label = (vi ? "Câu " : "Question ") + (i + 1) + " · " + names[state];
          const Icon = state === "incorrect" ? X : state === "skipped" ? Minus : Check;
          return (
            <button
              type="button"
              key={questions[i].id}
              title={label}
              aria-label={label}
              data-state={state}
              onClick={() => jump(i)}
            >
              {i + 1}
              {state !== "unanswered" && <Icon aria-hidden size={14} strokeWidth={2.5} />}
            </button>
          );
        })}
      </div>
      {pending.length > 0 && (
        <button type="button" className="question-jump" onClick={() => jump(pending[0])}>
          {reviews ? (vi ? "Cần xem lại" : "Review mistakes") : vi ? "Chưa trả lời" : "Unanswered"}{" "}
          · {pending.length}
          <ArrowDown aria-hidden size={15} />
        </button>
      )}
    </nav>
  );
}
