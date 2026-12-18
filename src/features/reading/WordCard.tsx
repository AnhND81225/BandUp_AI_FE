import { AskCoach, Pronounce } from "../knowledge/LanguageTools";
import { BookOpen, Layers3 } from "lucide-react";
import type { Word } from "./Vocabulary";

export function WordCard({
  card,
  shown,
  index,
  count,
  scheduled = false,
}: {
  card: Word;
  shown: boolean;
  index: number;
  count: number;
  scheduled?: boolean;
}) {
  const { lemma, context, sense } = card;
  const escaped = lemma.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match =
    escaped && new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "iu").exec(context);
  return (
    <div className="study-cover word-cover">
      <div className="study-topic">
        <Layers3 size={17} aria-hidden />
        {scheduled ? "Scheduled review" : "Free practice"}
        <span>{scheduled ? count + " remaining" : index + 1 + " / " + count}</span>
      </div>
      {!scheduled && <progress aria-label="Card position" value={index + 1} max={count} />}
      <h2>{lemma}</h2>
      <div className="study-actions">
        {card.ipa && <span>{card.ipa}</span>}
        <Pronounce key={lemma} word={lemma} />
        {card.origin && (
          <span className="study-note">
            {card.origin === "REVIEWED_READING"
              ? "Reviewed reading"
              : "Personal · " + card.origin.charAt(0) + card.origin.slice(1).toLowerCase()}
          </span>
        )}
        {card.topic && <strong>{card.topic}</strong>}
      </div>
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
      <div className="study-example">
        <div className="study-topic">
          <BookOpen size={16} aria-hidden />
          Meaning
        </div>
        {shown ? <strong>{sense}</strong> : <span>What does this word mean here?</span>}
      </div>
      {shown && card.collocation && (
        <p>
          <strong>Common pairing</strong> · {card.collocation}
        </p>
      )}
      {shown && !scheduled && (
        <AskCoach
          question={`How can I use “${lemma}” naturally in my writing? Give one example and explain a common mistake.`}
        />
      )}
    </div>
  );
}
