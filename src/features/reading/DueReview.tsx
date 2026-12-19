import { tr } from "../../i18n";
import { ApiError } from "../../services/api";
import { WordCard } from "./WordCard";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useAppStore } from "../../store/useAppStore";
import { useEffect, useState } from "react";
import { api } from "../../services/api";
import { ActionPillButton } from "../../components/common/ActionPillButton";
import type { Word } from "./Vocabulary";

type Card = Word & { id: string; revision: number };
export function DueReview() {
  const { vietnamese: vi } = useAppStore();
  const [queue, setQueue] = useState<Card[]>(),
    [index, setIndex] = useState(0),
    [shown, setShown] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [refresh, setRefresh] = useState(0),
    [receipt, setReceipt] = useState("");
  useEffect(() => {
    const c = new AbortController();
    setQueue(undefined);
    setIndex(0);
    setShown(false);
    setError("");
    api<{ items: Card[] }>("/profile/vocabulary/due", { signal: c.signal })
      .then(({ items }) => {
        if (!c.signal.aborted) setQueue(items);
      })
      .catch((e) => {
        if (!c.signal.aborted) setError(e.message);
      });
    return () => c.abort();
  }, [refresh]);
  const card = queue?.[index];
  async function rate(rating: NonNullable<Word["lastRating"]>) {
    if (!card || busy) return;
    setBusy(true);
    try {
      const result = await api<{
        id: string;
        revision: number;
        rating: string;
        nextReviewAt: string;
      }>("/profile/vocabulary/" + card.id + "/review", {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({ rating, expectedRevision: card.revision }),
      });
      if (
        result.id !== card.id ||
        result.rating !== rating ||
        result.revision !== card.revision + 1 ||
        !Number.isFinite(Date.parse(result.nextReviewAt))
      )
        throw new Error("Review not confirmed.");
      setReceipt(card.lemma + " · Next review " + new Date(result.nextReviewAt).toLocaleString());
      setShown(false);
      const remaining = queue?.filter((item) => item.id !== card.id);
      setQueue(remaining?.length ? remaining : undefined);
      if (!remaining?.length) setRefresh((n) => n + 1);
      setIndex(0);
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        setReceipt("This card changed. Check your updated queue.");
        setRefresh((n) => n + 1);
      } else setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-col gap-md" aria-live="polite">
      {receipt && <p>{receipt}</p>}
      {error ? (
        <p role="alert">{error}</p>
      ) : !queue ? (
        <p>{tr("Checking your schedule…")}</p>
      ) : card ? (
        <section className="review-deck" aria-label={tr("Vocabulary studio")}>
          <WordCard
            key={card.id}
            disabled={busy}
            onFlip={() => setShown((v) => !v)}
            scheduled
            card={card}
            index={index}
            count={queue.length}
            shown={shown}
          />
          {shown ? (
            <div className="study-ratings">
              {(
                [
                  ["AGAIN", "Again"],
                  ["HARD", "Hard"],
                  ["GOOD", "Good"],
                  ["EASY", "Easy"],
                ] as const
              ).map(([rating, label]) => (
                <button
                  className="ui-button"
                  key={rating}
                  data-rating={rating}
                  disabled={busy}
                  onClick={() => rate(rating)}
                >
                  {tr(label)}
                </button>
              ))}
            </div>
          ) : (
            <ActionPillButton onClick={() => setShown(true)}>{tr("Show meaning")}</ActionPillButton>
          )}
          {queue.length > 1 && (
            <div className="flex justify-between text-sm text-[#52627c]">
              {([-1, 1] as const).map((step) => (
                <button
                  key={step}
                  className="inline-flex gap-2 items-center cursor-pointer py-2 disabled:opacity-40"
                  disabled={busy || !queue[index + step]}
                  onClick={() => {
                    setShown(false);
                    setIndex(index + step);
                  }}
                >
                  {step === -1 ? (
                    <>
                      <ArrowLeft size={16} />
                      {vi ? "Thẻ trước" : "Previous"}
                    </>
                  ) : (
                    <>
                      {vi ? "Thẻ tiếp" : "Next"}
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="review-deck rounded-[30px] bg-white p-8 text-center">
          <img
            alt=""
            className="mx-auto h-36 object-contain"
            src="/study/skill_reading_cutout.png"
          />
          <h2>{receipt ? tr("Review complete.") : tr("No cards due right now.")}</h2>
          <a href="#knowledge-hub?study=words" className="ui-button">
            {vi ? "Luyện tự do" : "Free practice"}
          </a>
        </section>
      )}
      {queue && !card && (
        <a className="ui-button" href="#today">
          {tr("Return to Learning Journey")}
        </a>
      )}
      {(error || (queue && !card)) && (
        <button
          className="ui-button"
          onClick={() => {
            setReceipt("");
            setRefresh((n) => n + 1);
          }}
        >
          {tr("Check due cards")}
        </button>
      )}
    </div>
  );
}
