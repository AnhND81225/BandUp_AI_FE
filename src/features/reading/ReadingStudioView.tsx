import { useEffect, useState } from "react";
import { usePrototypeStore } from "../../store/usePrototypeStore";

interface VocabEntry {
  word: string;
  phonetic: string;
  pos: string;
  def: string;
  collocation: string;
  sentenceBefore: string;
  sentenceAfter: string;
}

const VOCAB_ENTRIES: Record<string, VocabEntry> = {
  mitigate: {
    word: "mitigate",
    phonetic: "/ˈmɪt.ɪ.ɡeɪt/",
    pos: "verb",
    def: "To make something less severe, harmful, or painful.",
    collocation: "mitigate risks / mitigate outages",
    sentenceBefore: '"Localized microgrids help cities ',
    sentenceAfter: ' widespread blackouts."',
  },
  intermittent: {
    word: "intermittent",
    phonetic: "/ˌɪn.təˈmɪt.ənt/",
    pos: "adjective",
    def: "Occurring at irregular intervals; not continuous or steady.",
    collocation: "intermittent supply / intermittent renewable power",
    sentenceBefore: '"Critics nevertheless note that ',
    sentenceAfter: ' sunlight still requires battery reserves."',
  },
};

export function ReadingStudioView() {
  const { navigate, saveFlashcard } = usePrototypeStore();

  const [secondsLeft, setSecondsLeft] = useState(18 * 60 + 40);
  const [activeWord, setActiveWord] = useState<string | null>("mitigate");
  const [savedWords, setSavedWords] = useState<Record<string, boolean>>({});
  const [highlightedEvidence, setHighlightedEvidence] = useState<"q1" | "q2">("q1");
  const [q1Answer, setQ1Answer] = useState<"True" | "False" | "Not Given" | null>(null);
  const [q2Answer, setQ2Answer] = useState<string | null>(null);
  const [checkedResult, setCheckedResult] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  const activeVocab = activeWord ? VOCAB_ENTRIES[activeWord] : null;

  const handleSaveVocab = () => {
    if (!activeVocab) return;
    saveFlashcard({
      word: activeVocab.word,
      phonetic: activeVocab.phonetic,
      pos: activeVocab.pos,
      source: "Reading Passage 2",
      sentenceBefore: activeVocab.sentenceBefore,
      sentenceHighlight: activeVocab.word,
      sentenceAfter: activeVocab.sentenceAfter,
      definition: activeVocab.def,
      collocations: activeVocab.collocation,
    });
    setSavedWords((prev) => ({ ...prev, [activeVocab.word]: true }));
  };

  const handleCheckAnswers = () => {
    if (!q1Answer || !q2Answer) {
      setCheckedResult("Answer both questions before checking your score.");
      return;
    }
    const score = (q1Answer === "False" ? 1 : 0) + (q2Answer === "A" ? 1 : 0);
    setCheckedResult(
      `Score: ${score} / 2 · ${
        score === 2
          ? "Both answers accurate (Band 7.5+ inference)"
          : "Review the highlighted evidence spans in Paragraphs B & C"
      }`,
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface">
      {/* Studio Contextual Header */}
      <header className="sticky top-0 z-20 bg-surface border-b border-border px-lg md:px-xl py-md flex flex-wrap items-center justify-between gap-md">
        <div className="flex items-center gap-md min-w-0">
          <button
            type="button"
            onClick={() => navigate("learning-hub")}
            aria-label="Back to Learning Hub"
            className="inline-flex items-center justify-center w-9 h-9 rounded bg-surface border border-border text-on-surface-secondary hover:bg-surface-subtle hover:text-on-surface transition-colors duration-150 shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-sm">
              <h1 className="font-headline text-title-md text-on-surface truncate">
                Reading Studio · Passage 2
              </h1>
              <span className="hidden sm:inline-flex items-center px-sm py-xs rounded-full bg-primary-container text-on-primary-container font-label text-label-sm shrink-0">
                Band 7.0+
              </span>
            </div>
            <span className="font-label text-label-sm text-on-surface-secondary truncate">
              Click highlighted words for definitions & evidence
            </span>
          </div>
        </div>

        <div className="flex items-center gap-md shrink-0">
          <div className="inline-flex items-center gap-xs px-md py-sm rounded bg-surface-subtle border border-border font-label text-label-md text-on-surface tabular-nums">
            <span
              className="material-symbols-outlined text-[16px] text-on-surface-secondary"
              aria-hidden="true"
            >
              timer
            </span>
            <span>
              {mins}:{secs}
            </span>
          </div>
          <button
            type="button"
            onClick={handleCheckAnswers}
            className="px-lg py-sm rounded bg-primary text-on-primary font-label text-label-lg hover:opacity-95 transition-opacity duration-150 shrink-0 whitespace-nowrap"
          >
            Check Answers
          </button>
        </div>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-w-0">
        {/* LEFT PANE: Reading Passage */}
        <section className="lg:col-span-7 bg-surface border-b lg:border-b-0 lg:border-r border-border p-lg md:p-2xl flex flex-col gap-xl relative">
          <div className="max-w-prose flex flex-col gap-lg">
            <div className="flex flex-col gap-xs">
              <span className="font-label text-label-md text-primary">
                Academic Reading · Urban Engineering
              </span>
              <h2 className="font-headline text-headline-lg text-on-surface text-balance">
                The Architecture of Urban Microgrids
              </h2>
            </div>

            {/* Paragraph A */}
            <div className="flex gap-md items-start">
              <span className="font-label text-label-md text-on-primary-container bg-primary-container w-7 h-7 rounded-full inline-flex items-center justify-center shrink-0">
                A
              </span>
              <p className="font-body text-body-lg text-on-surface text-pretty leading-relaxed">
                For over a century, metropolitan electricity relied on distant power stations
                feeding sprawling transmission lines. While centralized grids achieved economies of
                scale, extreme weather increasingly exposes their fragility. Localized microgrids
                offer a resilient alternative by generating and storing energy close to where it is
                consumed, helping cities{" "}
                <button
                  type="button"
                  onClick={() => setActiveWord("mitigate")}
                  className="px-xs rounded bg-ai-container text-on-ai-container font-medium underline decoration-ai-accent decoration-2"
                >
                  mitigate
                </button>{" "}
                widespread blackouts.
              </p>
            </div>

            {/* Paragraph B */}
            <div className="flex gap-md items-start">
              <span className="font-label text-label-md text-on-primary-container bg-primary-container w-7 h-7 rounded-full inline-flex items-center justify-center shrink-0">
                B
              </span>
              <p className="font-body text-body-lg text-on-surface text-pretty leading-relaxed">
                Neighborhood solar microgrids allow surplus electricity to be shared locally during
                peak afternoon demand.{" "}
                <span
                  id="evidence-q1"
                  className={`transition-colors duration-150 px-xs rounded ${
                    highlightedEvidence === "q1" ? "bg-warning-container text-on-surface" : ""
                  }`}
                >
                  Although installation costs remain higher than standard grid hookups, municipal
                  subsidies in three pilot cities reduced payback periods to under six years.
                </span>{" "}
                Critics nevertheless note that{" "}
                <button
                  type="button"
                  onClick={() => setActiveWord("intermittent")}
                  className="px-xs rounded bg-ai-container text-on-ai-container font-medium underline decoration-ai-accent decoration-2"
                >
                  intermittent
                </button>{" "}
                sunlight still requires battery reserves.
              </p>
            </div>

            {/* Paragraph C */}
            <div className="flex gap-md items-start">
              <span className="font-label text-label-md text-on-primary-container bg-primary-container w-7 h-7 rounded-full inline-flex items-center justify-center shrink-0">
                C
              </span>
              <p className="font-body text-body-lg text-on-surface text-pretty leading-relaxed">
                <span
                  id="evidence-q2"
                  className={`transition-colors duration-150 px-xs rounded ${
                    highlightedEvidence === "q2" ? "bg-warning-container text-on-surface" : ""
                  }`}
                >
                  Beyond emergency backup, smart controllers balance household appliances
                  automatically when wholesale tariffs spike.
                </span>{" "}
                Early adopters in Copenhagen reported a 14% drop in annual utility bills, though
                engineers caution that older apartment blocks require costly rewiring before joining
                a shared loop.
              </p>
            </div>
          </div>

          {/* Contextual Dictionary Popover Card */}
          {activeVocab ? (
            <aside
              aria-label="Contextual dictionary"
              className="max-w-(--container-md) bg-surface border-2 border-ai-accent rounded-lg p-lg shadow-md flex flex-col gap-sm"
            >
              <div className="flex items-start justify-between gap-md">
                <div className="flex items-baseline gap-sm">
                  <span className="font-headline text-title-lg text-on-surface">
                    {activeVocab.word}
                  </span>
                  <span className="font-body text-body-sm text-on-surface-secondary">
                    {activeVocab.phonetic}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveWord(null)}
                  aria-label="Close definition"
                  className="text-on-surface-secondary hover:text-on-surface"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    close
                  </span>
                </button>
              </div>
              <p className="font-body text-body-sm text-on-surface">{activeVocab.def}</p>
              <div className="flex flex-wrap items-center justify-between gap-sm pt-xs border-t border-border">
                <span className="font-label text-label-sm text-on-ai-container">
                  Collocation: {activeVocab.collocation}
                </span>
                <button
                  type="button"
                  onClick={handleSaveVocab}
                  className="px-md py-xs rounded bg-primary-container text-on-primary-container font-label text-label-sm hover:opacity-90 whitespace-nowrap"
                >
                  {savedWords[activeVocab.word] ? "Saved" : "Save to Knowledge Hub"}
                </button>
              </div>
            </aside>
          ) : null}
        </section>

        {/* RIGHT PANE: Interactive Questions */}
        <aside className="lg:col-span-5 p-lg md:p-xl flex flex-col gap-lg">
          <div className="flex items-center justify-between gap-sm">
            <h2 className="font-title text-title-lg text-on-surface">Questions 1–2</h2>
            <span className="font-label text-label-sm text-on-surface-secondary">
              True / False / Not Given & MCQ
            </span>
          </div>

          {checkedResult ? (
            <div className="p-md rounded-md bg-success-container border border-border font-label text-label-md text-on-success-container">
              {checkedResult}
            </div>
          ) : null}

          {/* Question 1 */}
          <article className="bg-surface border border-border rounded-lg p-lg shadow-sm flex flex-col gap-md">
            <div className="flex items-center justify-between gap-sm">
              <span className="font-label text-label-md text-primary">Question 1 · T / F / NG</span>
              <button
                type="button"
                onClick={() => setHighlightedEvidence("q1")}
                className="font-label text-label-sm text-on-ai-container bg-ai-container px-sm py-xs rounded-full whitespace-nowrap"
              >
                Highlight Evidence
              </button>
            </div>
            <p className="font-body text-body-md text-on-surface">
              Pilot cities eliminated all upfront installation costs for solar microgrids.
            </p>
            <div className="grid grid-cols-3 gap-sm">
              {(["True", "False", "Not Given"] as const).map((opt) => {
                const selected = q1Answer === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setQ1Answer(opt);
                      setCheckedResult(null);
                    }}
                    className={`py-sm rounded font-label text-label-md ${
                      selected
                        ? "border-2 border-primary bg-primary-container text-on-primary-container"
                        : "border border-border bg-surface text-on-surface hover:border-primary"
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            <div className="p-md rounded-md bg-background border border-border flex flex-col gap-xs">
              <span className="font-label text-label-sm text-on-ai-container">
                Paraphrasing Breakdown (Para B)
              </span>
              <p className="font-body text-body-sm text-on-surface-secondary">
                "Eliminated all costs" contradicts{" "}
                <span className="text-on-surface font-medium">
                  "installation costs remain higher... reduced payback periods"
                </span>
                .
              </p>
            </div>
          </article>

          {/* Question 2 */}
          <article className="bg-surface border border-border rounded-lg p-lg shadow-sm flex flex-col gap-md">
            <div className="flex items-center justify-between gap-sm">
              <span className="font-label text-label-md text-primary">
                Question 2 · Multiple Choice
              </span>
              <button
                type="button"
                onClick={() => setHighlightedEvidence("q2")}
                className="font-label text-label-sm text-on-ai-container bg-ai-container px-sm py-xs rounded-full whitespace-nowrap"
              >
                Highlight Evidence
              </button>
            </div>
            <p className="font-body text-body-md text-on-surface">
              How do smart controllers help households outside of power outages?
            </p>
            <div className="flex flex-col gap-xs">
              {[
                {
                  key: "A",
                  text: "A. They adjust appliance usage when electricity prices surge.",
                },
                {
                  key: "B",
                  text: "B. They rewire older apartment buildings automatically.",
                },
                {
                  key: "C",
                  text: "C. They replace municipal subsidies in Copenhagen.",
                },
              ].map((opt) => {
                const selected = q2Answer === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setQ2Answer(opt.key);
                      setCheckedResult(null);
                    }}
                    className={`text-left p-md rounded font-body text-body-sm text-on-surface ${
                      selected
                        ? "border-2 border-primary bg-primary-container"
                        : "border border-border bg-surface hover:border-primary"
                    }`}
                  >
                    {opt.text}
                  </button>
                );
              })}
            </div>
          </article>
        </aside>
      </main>
    </div>
  );
}
