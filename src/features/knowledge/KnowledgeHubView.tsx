import { useState } from "react";
import { AppShell } from "../../components/layout/AppShell";
import { MISTAKE_DNA_ITEMS } from "../../data/mockCurriculum";
import { useAppStore } from "../../store/useAppStore";

type KnowledgeTab = "srs" | "connections" | "saved";

const SEMANTIC_LINKS = [
  {
    word: "mitigate",
    gloss: "reduce severity",
    collocations: "mitigate risks, mitigate congestion, mitigate impact",
  },
  {
    word: "alleviate",
    gloss: "ease congestion / pressure",
    collocations: "alleviate traffic congestion, alleviate poverty",
  },
  {
    word: "curb",
    gloss: "limit emissions / growth",
    collocations: "curb carbon emissions, curb urban sprawl",
  },
];

const WORD_WEB_ITEMS = [
  {
    word: "alleviate",
    phonetic: "/əˈliː.vi.eɪt/",
    pos: "verb",
    collocations: "alleviate traffic congestion, alleviate poverty",
    definition: "To make suffering, deficiency, or a problem less severe.",
    sentenceBefore: '"Expanding affordable rail networks can ',
    sentenceHighlight: "alleviate",
    sentenceAfter: ' traffic congestion in growing suburbs."',
  },
  {
    word: "intermittent",
    phonetic: "/ˌɪn.təˈmɪt.ənt/",
    pos: "adjective",
    collocations: "intermittent supply, intermittent rainfall",
    definition: "Occurring at irregular intervals; not continuous or steady.",
    sentenceBefore: '"Critics nevertheless note that ',
    sentenceHighlight: "intermittent",
    sentenceAfter: ' sunlight still requires battery reserves."',
  },
  {
    word: "induced demand",
    phonetic: "/ɪnˈdjuːst dɪˈmɑːnd/",
    pos: "noun phrase",
    collocations: "trigger induced demand, urban sprawl",
    definition: "Phenomenon where increasing supply of road capacity causes more people to drive.",
    sentenceBefore: '"Expanding multi-lane roads often triggers ',
    sentenceHighlight: "induced demand",
    sentenceAfter: ' within a few years."',
  },
  {
    word: "curb",
    phonetic: "/kɜːb/",
    pos: "verb",
    collocations: "curb emissions, curb private car use",
    definition: "To restrain or keep something undesirable under control.",
    sentenceBefore: '"Congestion pricing can help municipalities ',
    sentenceHighlight: "curb",
    sentenceAfter: ' unnecessary peak-hour trips."',
  },
  {
    word: "subsidize",
    phonetic: "/ˈsʌb.sɪ.daɪz/",
    pos: "verb",
    collocations: "subsidize public transit, subsidize clean energy",
    definition: "To support an organization or activity financially to keep prices low.",
    sentenceBefore: '"City councils often ',
    sentenceHighlight: "subsidize",
    sentenceAfter: ' regional rail fares to encourage ridership."',
  },
  {
    word: "viable",
    phonetic: "/ˈvaɪ.ə.bəl/",
    pos: "adjective",
    collocations: "viable alternative, economically viable",
    definition: "Capable of working successfully; feasible in practice.",
    sentenceBefore: '"Dedicated bus rapid transit offers a ',
    sentenceHighlight: "viable",
    sentenceAfter: ' alternative for mid-sized cities."',
  },
];

export function KnowledgeHubView() {
  const {
    flashcards,
    saveFlashcard,
    navigate,
    coachOpen,
    setCoachOpen,
    setListeningStartMode,
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<KnowledgeTab>("srs");
  const [cardIndex, setCardIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(true);
  const [intervals, setIntervals] = useState<Record<string, string>>({});
  const [ratedNotice, setRatedNotice] = useState<string | null>(null);
  const [selectedSemanticWord, setSelectedSemanticWord] = useState("mitigate");
  const [savedWebFeedback, setSavedWebFeedback] = useState<string | null>(null);

  const safeIndex = flashcards.length > 0 ? cardIndex % flashcards.length : 0;
  const currentCard = flashcards[safeIndex];
  const currentInterval = currentCard
    ? intervals[currentCard.id] ?? currentCard.interval
    : "4 days";

  const handleRateCard = (nextInterval: string, label: string) => {
    if (!currentCard) return;
    setIntervals((prev) => ({
      ...prev,
      [currentCard.id]: nextInterval,
    }));
    setRatedNotice(
      `Scheduled "${currentCard.word}" for ${label}. Moving to next card.`
    );
    setShowAnswer(true);
    setCardIndex((prev) => (prev + 1) % flashcards.length);
  };

  const handleSelectSemantic = (word: string) => {
    setSelectedSemanticWord(word);
    const idx = flashcards.findIndex(
      (c) => c.word.toLowerCase() === word.toLowerCase()
    );
    if (idx !== -1) {
      setCardIndex(idx);
      setShowAnswer(true);
      setRatedNotice(null);
    }
  };

  return (
    <AppShell
      coachContext="Knowledge Hub"
      coachInsightTitle="Memory tip"
      coachInsightBody='Pair "mitigate" with a noun like "risks" or "congestion" when reviewing—collocations stick 2x faster in Writing Task 2 than isolated words.'
      coachPlaceholder="e.g., Difference: mitigate vs alleviate?"
      coachInputLabel="Ask about a word"
      coachQuickActions={[
        {
          label: "Practice saved words in Writing Studio",
          icon: "edit_note",
          onClick: () => navigate("writing-studio"),
        },
        {
          label: "Inspect recurring slips in Mistake DNA",
          icon: "biotech",
          onClick: () => navigate("mistake-dna"),
        },
      ]}
    >
      {/* Page Header */}
      <section className="flex flex-col gap-lg">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-md">
          <div className="flex flex-col gap-xs">
            <h1 className="font-headline text-headline-lg text-on-surface text-balance">
              Knowledge Hub
            </h1>
            <p className="font-body text-body-md text-on-surface-secondary text-pretty max-w-prose">
              Your personal vault of academic collocations, semantic word networks, spaced-repetition flashcards, and saved mistakes.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCoachOpen(!coachOpen)}
            aria-expanded={coachOpen}
            className="hidden lg:inline-flex items-center gap-sm px-lg py-sm rounded bg-ai-container text-on-ai-container font-label text-label-lg hover:opacity-90 shrink-0 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              auto_awesome
            </span>
            <span>AI Coach</span>
          </button>
        </div>

        {/* Workspace Tabs */}
        <div
          role="tablist"
          aria-label="Knowledge Hub views"
          className="flex flex-wrap items-center gap-xs p-xs rounded-md bg-surface border border-border w-fit"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "srs"}
            onClick={() => setActiveTab("srs")}
            className={`px-md py-sm rounded-sm font-label text-label-md whitespace-nowrap transition-colors duration-150 ${
              activeTab === "srs"
                ? "bg-primary-container text-on-primary-container"
                : "text-on-surface-secondary hover:text-on-surface"
            }`}
          >
            Spaced Repetition ({flashcards.length} due)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "connections"}
            onClick={() => setActiveTab("connections")}
            className={`px-md py-sm rounded-sm font-label text-label-md whitespace-nowrap transition-colors duration-150 ${
              activeTab === "connections"
                ? "bg-primary-container text-on-primary-container"
                : "text-on-surface-secondary hover:text-on-surface"
            }`}
          >
            Semantic Connections
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "saved"}
            onClick={() => setActiveTab("saved")}
            className={`px-md py-sm rounded-sm font-label text-label-md whitespace-nowrap transition-colors duration-150 ${
              activeTab === "saved"
                ? "bg-primary-container text-on-primary-container"
                : "text-on-surface-secondary hover:text-on-surface"
            }`}
          >
            Saved Mistakes
          </button>
        </div>
      </section>

      {/* VIEW 1: Spaced Repetition Flashcard + Collocations */}
      {activeTab === "srs" && currentCard ? (
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-xl items-start">
          {/* Interactive Flashcard */}
          <article className="xl:col-span-7 bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col gap-xl">
            <div className="flex flex-wrap items-center justify-between gap-sm">
              <span className="px-md py-xs rounded-full bg-ai-container text-on-ai-container font-label text-label-sm tabular-nums">
                Card {safeIndex + 1} of {flashcards.length} · {currentCard.source}
              </span>
              <span className="font-label text-label-sm text-on-surface-secondary tabular-nums">
                Interval: {currentInterval}
              </span>
            </div>

            <div className="p-xl rounded-md bg-background border border-border flex flex-col gap-md">
              <div className="flex flex-wrap items-baseline gap-sm">
                <h2 className="font-headline text-headline-lg text-on-surface">
                  {currentCard.word}
                </h2>
                <span className="font-body text-body-md text-on-surface-secondary">
                  {currentCard.phonetic} · {currentCard.pos}
                </span>
              </div>
              <p className="font-body text-body-md text-on-surface">
                {currentCard.sentenceBefore}
                <span className="font-medium text-primary">
                  {currentCard.sentenceHighlight}
                </span>
                {currentCard.sentenceAfter}
              </p>

              {showAnswer ? (
                <div className="pt-md border-t border-border flex flex-col gap-sm">
                  <span className="font-label text-label-md text-on-surface">
                    Meaning &amp; Collocations
                  </span>
                  <p className="font-body text-body-sm text-on-surface-secondary">
                    {currentCard.definition} Common pairs:{" "}
                    <span className="text-on-surface font-medium">
                      {currentCard.collocations}
                    </span>
                    .
                  </p>
                </div>
              ) : null}
            </div>

            {ratedNotice ? (
              <div className="p-sm rounded-md bg-success-container border border-border font-body text-body-sm text-on-success-container">
                {ratedNotice}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-md">
              <button
                type="button"
                onClick={() => setShowAnswer((prev) => !prev)}
                className="px-md py-sm rounded border border-border bg-surface text-on-surface font-label text-label-md hover:bg-surface-subtle whitespace-nowrap shrink-0"
              >
                {showAnswer ? "Hide Answer" : "Show Answer"}
              </button>
              <div className="flex flex-wrap items-center gap-sm">
                <button
                  type="button"
                  onClick={() => handleRateCard("1 day", "1d")}
                  className="px-md py-sm rounded bg-warning-container text-on-warning-container font-label text-label-md hover:opacity-90 whitespace-nowrap shrink-0"
                >
                  Again (1d)
                </button>
                <button
                  type="button"
                  onClick={() => handleRateCard("4 days", "4d")}
                  className="px-md py-sm rounded bg-primary-container text-on-primary-container font-label text-label-md hover:opacity-90 whitespace-nowrap shrink-0"
                >
                  Good (4d)
                </button>
                <button
                  type="button"
                  onClick={() => handleRateCard("9 days", "9d")}
                  className="px-md py-sm rounded bg-success-container text-on-success-container font-label text-label-md hover:opacity-90 whitespace-nowrap shrink-0"
                >
                  Easy (9d)
                </button>
              </div>
            </div>
          </article>

          {/* Semantic Word Cluster Preview */}
          <article className="xl:col-span-5 bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col gap-lg">
            <div className="flex flex-col gap-xs">
              <h2 className="font-title text-title-lg text-on-surface">
                Semantic Connections
              </h2>
              <p className="font-body text-body-sm text-on-surface-secondary">
                Related Band 7.5+ verbs for Task 2 essays
              </p>
            </div>

            <div className="flex flex-col gap-sm">
              {SEMANTIC_LINKS.map((item) => {
                const isSelected =
                  selectedSemanticWord.toLowerCase() === item.word.toLowerCase();
                return (
                  <button
                    key={item.word}
                    type="button"
                    onClick={() => handleSelectSemantic(item.word)}
                    className={`w-full text-left p-md rounded-md flex items-center justify-between gap-sm transition-colors duration-150 ${
                      isSelected
                        ? "bg-primary-container border border-primary"
                        : "bg-background border border-border hover:border-primary"
                    }`}
                  >
                    <span
                      className={`font-title text-title-md ${
                        isSelected ? "text-on-primary-container" : "text-on-surface"
                      }`}
                    >
                      {item.word}
                    </span>
                    <span
                      className={`font-body text-body-sm ${
                        isSelected
                          ? "font-label text-label-sm text-on-primary-container"
                          : "text-on-surface-secondary"
                      }`}
                    >
                      {item.gloss}
                    </span>
                  </button>
                );
              })}
            </div>
          </article>
        </section>
      ) : null}

      {/* VIEW 2: Semantic Connections */}
      {activeTab === "connections" ? (
        <section className="bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col gap-lg">
          <div className="flex flex-wrap items-center justify-between gap-sm">
            <div className="flex flex-col gap-xs">
              <h2 className="font-title text-title-lg text-on-surface">
                Urban Policy &amp; Environment Word Web
              </h2>
              <p className="font-body text-body-sm text-on-surface-secondary">
                Save any academic collocation directly to your Spaced Repetition deck.
              </p>
            </div>
            {savedWebFeedback ? (
              <span className="px-md py-xs rounded-full bg-success-container text-on-success-container font-label text-label-sm">
                {savedWebFeedback}
              </span>
            ) : null}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-lg">
            {WORD_WEB_ITEMS.map((item) => {
              const inDeck = flashcards.some(
                (c) => c.word.toLowerCase() === item.word.toLowerCase()
              );
              return (
                <article
                  key={item.word}
                  className="p-lg rounded-md bg-background border border-border flex flex-col justify-between gap-md"
                >
                  <div className="flex flex-col gap-xs">
                    <div className="flex items-baseline justify-between gap-sm">
                      <span className="font-title text-title-md text-primary">
                        {item.word}
                      </span>
                      <span className="font-label text-label-sm text-on-surface-secondary">
                        {item.pos}
                      </span>
                    </div>
                    <span className="font-body text-body-sm text-on-surface-secondary">
                      Collocations: {item.collocations}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (inDeck) {
                        const idx = flashcards.findIndex(
                          (c) => c.word.toLowerCase() === item.word.toLowerCase()
                        );
                        if (idx !== -1) setCardIndex(idx);
                        setActiveTab("srs");
                      } else {
                        saveFlashcard({
                          word: item.word,
                          phonetic: item.phonetic,
                          pos: item.pos,
                          source: "Word Web · Urban Policy",
                          sentenceBefore: item.sentenceBefore,
                          sentenceHighlight: item.sentenceHighlight,
                          sentenceAfter: item.sentenceAfter,
                          definition: item.definition,
                          collocations: item.collocations,
                        });
                        setSavedWebFeedback(`Added "${item.word}" to SRS deck`);
                      }
                    }}
                    className={`w-full py-xs px-md rounded font-label text-label-md whitespace-nowrap ${
                      inDeck
                        ? "bg-primary-container text-on-primary-container hover:opacity-90"
                        : "bg-surface border border-border text-on-surface hover:bg-surface-subtle"
                    }`}
                  >
                    {inDeck ? "Practice in SRS" : "Save to Flashcards"}
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* VIEW 3: Saved Mistakes */}
      {activeTab === "saved" ? (
        <section className="flex flex-col gap-md">
          {MISTAKE_DNA_ITEMS.map((item) => (
            <article
              key={item.id}
              className="bg-surface border border-border rounded-lg p-lg shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-md"
            >
              <div className="flex flex-col gap-xs">
                <span
                  className={`font-label text-label-sm ${
                    item.badgeTone === "warning"
                      ? "text-on-warning-container"
                      : item.badgeTone === "success"
                      ? "text-on-success-container"
                      : "text-primary"
                  }`}
                >
                  {item.category} · {item.source}
                </span>
                {item.wrongExample ? (
                  <p className="font-body text-body-md text-on-surface">
                    <span className="text-error line-through">
                      {item.wrongExample}
                    </span>{" "}
                    →{" "}
                    <span className="text-on-success-container font-medium">
                      {item.rightExample}
                    </span>
                  </p>
                ) : (
                  <p className="font-body text-body-md text-on-surface">
                    {item.note}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  if (item.targetRoute === "listening-studio") {
                    setListeningStartMode("shadowing");
                  }
                  navigate(item.targetRoute);
                }}
                className="px-md py-xs rounded border border-border bg-surface text-on-surface font-label text-label-md hover:bg-surface-subtle whitespace-nowrap shrink-0"
              >
                {item.actionLabel}
              </button>
            </article>
          ))}
        </section>
      ) : null}
    </AppShell>
  );
}
