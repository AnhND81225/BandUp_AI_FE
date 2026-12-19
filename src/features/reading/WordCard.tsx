import { useId } from "react";
import { useAppStore } from "../../store/useAppStore";
import { tr } from "../../i18n";
import { AskCoach, Pronounce } from "../knowledge/LanguageTools";
import { RotateCw, Layers3 } from "lucide-react";
import type { Word } from "./Vocabulary";

export function WordCard({
  card,
  shown,
  index,
  count,
  onFlip,
  disabled,
  scheduled = false,
}: {
  card: Word;
  shown: boolean;
  index: number;
  count: number;
  onFlip: () => void;
  disabled?: boolean;
  scheduled?: boolean;
}) {
  const faceId = useId();
  const { lemma, context, sense } = card;
  const { vietnamese: vi } = useAppStore();
  const rating =
    card.lastRating === "AGAIN"
      ? tr("Again")
      : card.lastRating === "HARD"
        ? tr("Hard")
        : card.lastRating === "GOOD"
          ? tr("Good")
          : card.lastRating === "EASY"
            ? tr("Easy")
            : null;
  const escaped = lemma.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match =
    escaped && new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "iu").exec(context);
  return (
    <div className="study-cover word-cover">
      <div className="study-topic">
        <Layers3 size={17} aria-hidden />
        {scheduled
          ? vi
            ? "Ôn theo lịch"
            : "Scheduled review"
          : vi
            ? "Luyện tự do"
            : "Free practice"}
        <span>
          {scheduled ? (vi ? "Còn " + count : count + " remaining") : index + 1 + " / " + count}
        </span>
      </div>
      {!scheduled && <progress aria-label={tr("Card position")} value={index + 1} max={count} />}
      <div className="word-stage">
        <button
          type="button"
          className="word-flip"
          aria-label={vi ? "Lật thẻ" : "Flip flashcard"}
          aria-describedby={faceId}
          aria-pressed={shown}
          disabled={disabled}
          onClick={onFlip}
        />
        <div id={faceId} aria-live="polite">
          <div className="word-face" key={String(shown)}>
            {card.topic && <span className="word-hint">{card.topic}</span>}
            <h2>{lemma}</h2>
            {card.ipa && <span>{card.ipa}</span>}
            {shown && <strong>{sense}</strong>}
            <p>
              {match ? (
                <>
                  {context.slice(0, match.index)}
                  <mark>{match[0]}</mark>
                  {context.slice(match.index + match[0].length)}
                </>
              ) : (
                context
              )}
            </p>
            {shown && card.collocation && (
              <span>
                {tr("Common pairing")} · {card.collocation}
              </span>
            )}
            <span className="word-hint">
              <RotateCw size={15} aria-hidden />
              {vi ? "Chạm để lật" : "Tap to flip"}
            </span>
          </div>
        </div>
      </div>
      <div className="study-actions">
        {card.revision === 0 ? (
          <span className="word-rating">{vi ? "Thẻ mới" : "New card"}</span>
        ) : (
          rating && (
            <span className="word-rating">
              {vi ? "Lần ôn trước" : "Last rating"} · {rating}
            </span>
          )
        )}
        <Pronounce key={lemma} word={lemma} />
        {card.origin && (
          <span className="study-note">
            {card.origin === "REVIEWED_READING"
              ? "Reviewed reading"
              : "Personal · " + card.origin.charAt(0) + card.origin.slice(1).toLowerCase()}
          </span>
        )}
      </div>
      {shown && !scheduled && (
        <AskCoach
          question={`How can I use “${lemma}” naturally in my writing? Give one example and explain a common mistake.`}
        />
      )}
    </div>
  );
}
