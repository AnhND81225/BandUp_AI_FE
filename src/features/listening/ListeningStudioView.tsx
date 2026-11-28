import { useEffect, useState } from "react";
import { useAppStore } from "../../store/useAppStore";

const TRANSCRIPT_LINES = [
  {
    ts: "00:18",
    speaker: "Dr. Evans (Tutor)",
    text: "Before you finalize your methodology, how are you gathering student commuting data?",
  },
  {
    ts: "00:42",
    speaker: "Liam",
    text: "We originally planned to interview students outside the library, though an online survey will reach far more commuters.",
  },
  {
    ts: "01:18",
    speaker: "Dr. Evans (Tutor)",
    text: "Good call. Also skip the plastic bottle audit—another research group published identical data last semester.",
  },
];

const TARGET_DICTATION =
  "We originally planned to interview students outside the library, though an online survey will reach far more commuters.";

export function ListeningStudioView() {
  const { navigate, listeningStartMode } = useAppStore();
  const [mode, setMode] = useState<"quiz" | "dictation" | "shadowing">(
    listeningStartMode
  );
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState("1.0x");
  const [activeTs, setActiveTs] = useState("00:42");
  const [showTranscript, setShowTranscript] = useState(true);
  const [q1Input, setQ1Input] = useState("");
  const [q2Choice, setQ2Choice] = useState<"A" | "B" | null>(null);
  const [dictationText, setDictationText] = useState("");
  const [checkedMsg, setCheckedMsg] = useState<string | null>(null);

  useEffect(() => {
    setMode(listeningStartMode);
  }, [listeningStartMode]);

  useEffect(() => {
    return () => {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speakSegment = (ts: string) => {
    setActiveTs(ts);
    const line = TRANSCRIPT_LINES.find((l) => l.ts === ts);
    if (!line || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(line.text);
    utterance.rate = parseFloat(speed.replace("x", "")) || 1;
    utterance.onend = () => setPlaying(false);
    setPlaying(true);
    window.speechSynthesis.speak(utterance);
  };

  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    } else {
      speakSegment(activeTs);
    }
  };

  const targetWords = TARGET_DICTATION.toLowerCase()
    .replace(/[^\w\s]/g, "")
    .split(/\s+/);
  const userWords = dictationText
    .toLowerCase()
    .replace(/[^\w\s]/g, "")
    .split(/\s+/)
    .filter(Boolean);
  const matchedWords = targetWords.filter((w, idx) => userWords[idx] === w).length;

  const handleCheck = () => {
    if (mode === "shadowing") return;
    if (mode === "dictation") {
      setCheckedMsg(dictationText.trim()
        ? `Dictation: ${matchedWords} / ${targetWords.length} words matched.`
        : "Type what you hear before checking your dictation.");
      return;
    }
    if (!q1Input.trim() || !q2Choice) {
      setCheckedMsg("Answer both questions before checking your score.");
      return;
    }
    const q1Ok = q1Input.trim().toLowerCase() === "online survey";
    const q2Ok = q2Choice === "B";
    setCheckedMsg(
      `Score: ${(q1Ok ? 1 : 0) + (q2Ok ? 1 : 0)} / 2 · ${
        q1Ok && q2Ok
          ? "Excellent trap awareness on speaker self-corrections!"
          : "Re-listen to 00:42 and 01:18 to verify."
      }`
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
            <h1 className="font-headline text-title-md text-on-surface truncate">
              Listening Studio · Part 3
            </h1>
            <span className="font-label text-label-sm text-on-surface-secondary truncate">
              Campus Sustainability Research Tutorial
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-md min-w-0 max-w-full">
          <div
            role="tablist"
            aria-label="Listening study mode"
            className="inline-flex flex-wrap items-center gap-xs p-xs rounded-md bg-surface-subtle border border-border"
          >
            {(["quiz", "dictation", "shadowing"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => { setMode(m); setCheckedMsg(null); }}
                className={`px-md py-xs rounded-sm font-label text-label-md capitalize whitespace-nowrap ${
                  mode === m
                    ? "bg-surface text-primary shadow-sm"
                    : "text-on-surface-secondary hover:text-primary"
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleCheck}
            disabled={mode === "shadowing"}
            className="px-lg py-sm rounded bg-primary text-on-primary font-label text-label-lg hover:opacity-95 disabled:opacity-50 shrink-0 whitespace-nowrap"
          >
            {mode === "dictation" ? "Check Dictation" : "Check Answers"}
          </button>
        </div>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-w-0">
        {/* LEFT/CENTER: Audio Player + Exercises */}
        <section className="lg:col-span-7 p-lg md:p-xl flex flex-col gap-xl">
          {/* Interactive Audio Player Card */}
          <article className="bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col gap-lg">
            <div className="flex flex-wrap items-center justify-between gap-md">
              <div className="flex items-center gap-md">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label="Play or pause audio"
                  className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary text-on-primary hover:opacity-95 shrink-0"
                >
                  <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                    {playing ? "pause" : "play_arrow"}
                  </span>
                </button>
                <div className="flex flex-col">
                  <span className="font-title text-title-md text-on-surface">
                    Track 03 · Tutorial Discussion
                  </span>
                  <span className="font-label text-label-sm text-on-surface-secondary tabular-nums">
                    {activeTs} / 02:45
                  </span>
                </div>
              </div>

              <div className="inline-flex items-center gap-xs p-xs rounded bg-surface-subtle border border-border">
                {["0.8x", "1.0x", "1.25x", "1.5x"].map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSpeed(sp)}
                    className={`px-sm py-xs rounded-sm font-label text-label-sm tabular-nums ${
                      speed === sp
                        ? "bg-surface text-primary shadow-sm"
                        : "text-on-surface-secondary hover:text-on-surface"
                    }`}
                  >
                    {sp}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-md rounded-md bg-background border border-border flex flex-col gap-sm">
              <div className="flex items-end justify-between gap-xs h-12" aria-hidden="true">
                {[16, 32, 40, 24, 44, 28, 20, 36, 48, 24, 32, 16, 40, 28, 20].map(
                  (h, idx) => (
                    <span
                      key={idx}
                      className={`flex-1 rounded-full ${
                        idx < 6
                          ? idx === 4
                            ? "bg-ai-accent"
                            : "bg-primary"
                          : "bg-border-strong"
                      }`}
                      style={{ height: `${h}px` }}
                    />
                  )
                )}
              </div>
              <div className="flex flex-wrap items-center gap-sm pt-xs">
                <span className="font-label text-label-sm text-on-surface-secondary">
                  Jump to:
                </span>
                {[
                  { ts: "00:18", label: "00:18 Intro" },
                  { ts: "00:42", label: "00:42 Survey Trap" },
                  { ts: "01:18", label: "01:18 Budget" },
                ].map((jump) => (
                  <button
                    key={jump.ts}
                    type="button"
                    onClick={() => speakSegment(jump.ts)}
                    className={`px-sm py-xs rounded-full font-label text-label-sm tabular-nums whitespace-nowrap ${
                      activeTs === jump.ts
                        ? "bg-primary-container text-on-primary-container"
                        : "bg-surface border border-border text-on-surface hover:border-primary"
                    }`}
                  >
                    {jump.label}
                  </button>
                ))}
              </div>
            </div>
          </article>

          {checkedMsg ? (
            <div className="p-md rounded-md bg-success-container border border-border font-label text-label-md text-on-success-container">
              {checkedMsg}
            </div>
          ) : null}

          {mode === "quiz" ? (
            <section className="bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col gap-lg">
              <div className="flex items-center justify-between gap-sm">
                <h2 className="font-title text-title-lg text-on-surface">
                  Listening Exercises
                </h2>
                <span className="font-label text-label-sm text-on-surface-secondary">
                  Questions 1–2
                </span>
              </div>

              <div className="flex flex-col gap-md">
                <div className="p-md rounded-md bg-background border border-border flex flex-col gap-sm">
                  <div className="flex items-center justify-between gap-sm">
                    <span className="font-label text-label-md text-primary">
                      1. Note Completion (No more than TWO words)
                    </span>
                    <span className="font-label text-label-sm text-on-surface-secondary tabular-nums">
                      00:42
                    </span>
                  </div>
                  <p className="font-body text-body-md text-on-surface">
                    Liam initially proposed interviewing students at the library, but they agreed to use an{" "}
                    <input
                      type="text"
                      value={q1Input}
                      onChange={(e) => { setQ1Input(e.target.value); setCheckedMsg(null); }}
                      aria-label="Question 1 answer"
                      className="inline-block w-40 mx-xs rounded border border-border bg-surface px-sm py-xs font-body text-body-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                    />{" "}
                    instead.
                  </p>
                </div>

                <div className="p-md rounded-md bg-background border border-border flex flex-col gap-sm">
                  <span className="font-label text-label-md text-primary">
                    2. Why did Dr. Evans reject the plastic bottle audit?
                  </span>
                  <div className="flex flex-col gap-xs">
                    {[
                      {
                        key: "A" as const,
                        text: "A. Cafeterias had already switched to glass dispensers.",
                      },
                      {
                        key: "B" as const,
                        text: "B. Another research group published identical data last semester.",
                      },
                    ].map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        aria-pressed={q2Choice === opt.key}
                        onClick={() => { setQ2Choice(opt.key); setCheckedMsg(null); }}
                        className={`text-left p-sm rounded font-body text-body-sm text-on-surface ${
                          q2Choice === opt.key
                            ? "border-2 border-primary bg-primary-container"
                            : "border border-border bg-surface hover:border-primary"
                        }`}
                      >
                        {opt.text}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          ) : null}

          {mode === "dictation" ? (
            <section className="bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col gap-lg">
              <div className="flex items-center justify-between gap-sm">
                <h2 className="font-title text-title-lg text-on-surface">
                  Dictation Practice
                </h2>
                <span className="px-sm py-xs rounded-full bg-ai-container text-on-ai-container font-label text-label-sm">
                  Segment 00:42–00:54
                </span>
              </div>
              <p className="font-body text-body-sm text-on-surface-secondary">
                Listen to the 12-second clip at 0.8x or 1.0x speed and type the exact sentence you hear.
              </p>
              <textarea
                rows={3}
                value={dictationText}
                aria-label="Dictation answer"
                onChange={(e) => { setDictationText(e.target.value); setCheckedMsg(null); }}
                className="w-full rounded-md border border-border bg-background p-md font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
              />
              <div className="flex items-center justify-between gap-sm">
                <span className="font-label text-label-sm text-on-success-container tabular-nums">
                  {matchedWords} / {targetWords.length} words matched
                </span>
                <button
                  type="button"
                  onClick={() => speakSegment("00:42")}
                  className="px-md py-sm rounded bg-primary-container text-on-primary-container font-label text-label-md"
                >
                  Replay Clip
                </button>
              </div>
            </section>
          ) : null}

          {mode === "shadowing" ? (
            <section className="bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col gap-lg">
              <div className="flex items-center justify-between gap-sm">
                <h2 className="font-title text-title-lg text-on-surface">
                  Shadowing Mode
                </h2>
                <span className="px-sm py-xs rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
                  Pacing & Stress
                </span>
              </div>
              <p className="font-body text-body-md text-on-surface leading-relaxed p-lg rounded-md bg-background border border-border">
                "We{" "}
                <span className="underline decoration-primary decoration-2 font-medium">
                  originally
                </span>{" "}
                planned to interview students outside the library,{" "}
                <span className="underline decoration-ai-accent decoration-2 font-medium">
                  though
                </span>{" "}
                an online survey will reach far more commuters."
              </p>
              <div className="flex flex-wrap items-center gap-md">
                <button
                  type="button"
                  disabled
                  aria-describedby="shadowing-unavailable"
                  className="inline-flex items-center gap-xs px-lg py-sm rounded bg-primary text-on-primary font-label text-label-md disabled:opacity-50 whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    mic_off
                  </span>
                  <span>
                    Recording unavailable
                  </span>
                </button>
                <span id="shadowing-unavailable" className="font-body text-body-sm text-on-surface-secondary">
                  Recording and pronunciation scoring are not available yet. Listen to the model and practise aloud on your own.
                </span>
              </div>
            </section>
          ) : null}
        </section>

        {/* RIGHT PANE: Interactive Timestamped Transcript */}
        <aside className="lg:col-span-5 bg-surface border-t lg:border-t-0 lg:border-l border-border p-lg md:p-xl flex flex-col gap-lg">
          <div className="flex items-center justify-between gap-sm pb-md border-b border-border">
            <div className="flex flex-col">
              <h2 className="font-title text-title-lg text-on-surface">
                Interactive Transcript
              </h2>
              <span className="font-label text-label-sm text-on-surface-secondary">
                Tap any line to jump audio
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowTranscript((v) => !v)}
              className="px-md py-xs rounded border border-border bg-background font-label text-label-sm text-on-surface hover:bg-surface-subtle whitespace-nowrap"
            >
              {showTranscript ? "Hide Text" : "Show Text"}
            </button>
          </div>

          {showTranscript ? (
            <div className="flex flex-col gap-md">
              {TRANSCRIPT_LINES.map((line) => {
                const active = activeTs === line.ts;
                return (
                  <button
                    key={line.ts}
                    type="button"
                    onClick={() => speakSegment(line.ts)}
                    className={`text-left p-md rounded-md flex flex-col gap-xs transition-colors duration-150 ${
                      active
                        ? "border-2 border-primary bg-primary-container"
                        : "border border-border bg-background hover:border-primary"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-sm w-full">
                      <span
                        className={`font-label text-label-sm ${
                          active ? "text-on-primary-container" : "text-primary"
                        }`}
                      >
                        {line.speaker}
                      </span>
                      <span
                        className={`font-label text-label-sm tabular-nums ${
                          active
                            ? "text-on-primary-container"
                            : "text-on-surface-secondary"
                        }`}
                      >
                        {line.ts}
                        {active && playing ? " · Playing" : ""}
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-on-surface">
                      {line.text}
                    </p>
                  </button>
                );
              })}
            </div>
          ) : null}
        </aside>
      </main>
    </div>
  );
}
