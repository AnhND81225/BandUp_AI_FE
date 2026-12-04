import { sessionSignal } from "../../services/api";
import { useEffect, useState } from "react";
import { SafeImage } from "../../components/common/SafeImage";
import { ASSETS } from "../../data/mockCurriculum";
import { useAppStore } from "../../store/useAppStore";

const CUE_CARDS = [
  {
    part: "Part 2 Cue Card",
    question: "Describe a public place in your city that you enjoy visiting.",
    bullets: [
      "Where it is and what it looks like",
      "How often you go there and what you do",
      "Why this place feels important to local residents",
    ],
    cue: 'You have 42 seconds left—wrap up with why the park matters to the community. Try using "shared green space".',
  },
  {
    part: "Part 3 Follow-Up 1",
    question: "Why do public parks remain essential as cities become denser?",
    bullets: [
      "Mention mental well-being and urban heat reduction",
      "Compare free public access with commercial spaces",
    ],
    cue: 'Anchor your answer with a clear topic phrase like "From a public health standpoint...".',
  },
  {
    part: "Part 3 Follow-Up 2",
    question: "Should municipal governments fund parks ahead of transit upgrades?",
    bullets: [
      "Use a balanced concession clause",
      "Give one concrete city example",
    ],
    cue: 'Try opening with "While transit directly eases congestion, green infrastructure..."',
  },
];

const WAVE_BARS = [16, 32, 44, 24, 40, 48, 28, 36, 20, 40, 24, 32, 16];

export function SpeakingStudioView() {
  const { navigate, profile } = useAppStore();
  const [mode, setMode] = useState<"guided" | "exam">("guided");
  const [recording, setRecording] = useState(true);
  const [cardIdx, setCardIdx] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(78);
  const [spokenInput, setSpokenInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [turns, setTurns] = useState<
    Array<{
      id: string;
      speaker: "examiner" | "learner";
      time: string;
      text: string;
      tags?: Array<{ text: string; tone: "success" | "warning" }>;
    }>
  >([
    {
      id: "t1",
      speaker: "examiner",
      time: "00:00",
      text: "Now I'd like you to describe a public place in your city that you enjoy visiting. You have up to two minutes.",
    },
    {
      id: "t2",
      speaker: "learner",
      time: "00:08 · Live",
      text: "\"I'd like to talk about Riverside Park, which is just ten minutes from where I live. It's a peaceful waterfront promenade lined with old trees and small cafes. I usually go there on Sunday mornings to read and unwind after a busy week...\"",
      tags: [
        { text: '+ "waterfront promenade"', tone: "success" },
        { text: 'Check /ɪ/ vowel in "live"', tone: "warning" },
      ],
    },
  ]);

  useEffect(() => {
    if (!recording) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((s) => (s < 120 ? s + 1 : 120));
    }, 1000);
    return () => window.clearInterval(id);
  }, [recording]);

  const mins = String(Math.floor(elapsedSeconds / 60)).padStart(2, "0");
  const secs = String(elapsedSeconds % 60).padStart(2, "0");
  const activeCard = CUE_CARDS[cardIdx];

  const handleSubmitTurn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!spokenInput.trim() || submitting) return;
    const candidateText = spokenInput.trim();
    setSpokenInput("");
    setErrorMsg(null);

    const newTurnId = `u-${Date.now()}`;
    setTurns((prev) => [
      ...prev,
      {
        id: newTurnId,
        speaker: "learner",
        time: `${mins}:${secs}`,
        text: `"${candidateText}"`,
      },
    ]);

    setSubmitting(true);
    try {
      const res = await fetch("/api/ai/speaking-reply", {
        signal: sessionSignal(),
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          part: activeCard.part,
          cueCard: activeCard.question,
          learnerTurn: candidateText,
          mode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to reach AI Examiner.");
      }

      setTurns((prev) => [
        ...prev.map((t) =>
          t.id === newTurnId
            ? {
                ...t,
                tags: [
                  { text: data.strengthTag || "Natural phrasing", tone: "success" as const },
                  ...(data.coachTip
                    ? [{ text: data.coachTip, tone: "warning" as const }]
                    : []),
                ],
              }
            : t
        ),
        {
          id: `e-${Date.now()}`,
          speaker: "examiner",
          time: `${mins}:${secs}`,
          text: data.examinerReply,
        },
      ]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to get examiner follow-up."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface">
      {/* Studio Contextual Header */}
      <header className="sticky top-0 z-20 bg-surface border-b border-border px-lg md:px-xl py-md flex flex-wrap items-center justify-between gap-md">
        <div className="flex items-center gap-md min-w-0">
          <button
            type="button"
            onClick={() => navigate("ai-studio")}
            aria-label="Back to AI Studio"
            className="inline-flex items-center justify-center w-9 h-9 rounded bg-surface border border-border text-on-surface-secondary hover:bg-surface-subtle hover:text-on-surface transition-colors duration-150 shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <div className="flex flex-col min-w-0">
            <h1 className="font-headline text-title-md text-on-surface truncate">
              Speaking Studio
            </h1>
            <span className="font-label text-label-sm text-on-surface-secondary truncate">
              Part 2 & Part 3 · Urban Living
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-md shrink-0">
          <div
            role="tablist"
            aria-label="Speaking mode"
            className="inline-flex items-center gap-xs p-xs rounded-md bg-surface-subtle border border-border"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "guided"}
              onClick={() => setMode("guided")}
              className={`px-md py-xs rounded-sm font-label text-label-md whitespace-nowrap ${
                mode === "guided"
                  ? "bg-surface text-primary shadow-sm"
                  : "text-on-surface-secondary hover:text-primary"
              }`}
            >
              Guided Practice
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "exam"}
              onClick={() => setMode("exam")}
              className={`px-md py-xs rounded-sm font-label text-label-md whitespace-nowrap ${
                mode === "exam"
                  ? "bg-surface text-primary shadow-sm"
                  : "text-on-surface-secondary hover:text-primary"
              }`}
            >
              Exam Simulation
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate("assessment")}
            className="px-lg py-sm rounded bg-surface border border-border text-on-surface font-label text-label-md hover:bg-surface-subtle shrink-0 whitespace-nowrap"
          >
            End Session
          </button>
        </div>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-w-0">
        {/* LEFT/CENTER: AI Examiner Stage & Recording Controls */}
        <section className="lg:col-span-7 p-lg md:p-2xl flex flex-col justify-between gap-xl">
          <div className="bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col gap-xl">
            <div className="flex flex-wrap items-center justify-between gap-md">
              <div className="flex items-center gap-md">
                <SafeImage
                  src={ASSETS.examinerAvatar}
                  alt="Oliver · AI Speaking Examiner"
                  className="w-14 h-14 rounded-full object-cover border border-border shrink-0"
                />
                <div className="flex flex-col">
                  <span className="font-title text-title-md text-on-surface">
                    Oliver · AI Examiner
                  </span>
                  <span className="font-label text-label-sm text-on-surface-secondary">
                    {recording
                      ? "Listening to your response"
                      : "Session paused"}
                  </span>
                </div>
              </div>

              <div className="inline-flex items-center gap-xs px-md py-sm rounded-full bg-primary-container text-on-primary-container font-label text-label-md tabular-nums shrink-0">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  schedule
                </span>
                <span>
                  {mins}:{secs} / 02:00
                </span>
              </div>
            </div>

            <div className="p-lg rounded-md bg-background border border-border flex flex-col gap-sm">
              <span className="font-label text-label-md text-primary">
                {activeCard.part}
              </span>
              <h2 className="font-headline text-headline-md text-on-surface text-balance">
                {activeCard.question}
              </h2>
              <ul className="font-body text-body-sm text-on-surface-secondary flex flex-col gap-xs pt-xs">
                {activeCard.bullets.map((b) => (
                  <li key={b}>• {b}</li>
                ))}
              </ul>
            </div>

            {/* Audio Waveform Visualizer */}
            <div className="p-lg rounded-md bg-surface-subtle border border-border flex flex-col gap-md items-center">
              <div className="flex items-center justify-center gap-xs h-12" aria-hidden="true">
                {WAVE_BARS.map((h, i) => (
                  <span
                    key={i}
                    className={`w-1.5 rounded-full transition-transform duration-150 ${
                      i % 3 === 2 ? "bg-ai-accent" : "bg-primary"
                    } ${recording ? "scale-y-100" : "scale-y-50 opacity-60"}`}
                    style={{ height: `${h}px` }}
                  />
                ))}
              </div>
              <span className="font-label text-label-md text-on-surface">
                {recording
                  ? "Microphone active · Speak naturally"
                  : "Recording paused"}
              </span>
            </div>

            {/* Recording Controls */}
            <div className="flex flex-wrap items-center justify-center gap-md">
              <button
                type="button"
                onClick={() => setRecording((r) => !r)}
                className="inline-flex items-center gap-sm px-xl py-md rounded-full bg-primary text-on-primary font-label text-label-lg hover:opacity-95 transition-opacity duration-150 whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  {recording ? "pause" : "mic"}
                </span>
                <span>{recording ? "Pause Recording" : "Resume Recording"}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCardIdx((i) => (i + 1) % CUE_CARDS.length);
                  setElapsedSeconds(0);
                }}
                className="inline-flex items-center gap-sm px-lg py-md rounded-full bg-surface border border-border text-on-surface font-label text-label-lg hover:bg-surface-subtle transition-colors duration-150 whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  skip_next
                </span>
                <span>Next Question</span>
              </button>
            </div>
          </div>

          {mode === "guided" ? (
            <div className="p-lg rounded-lg bg-ai-container border border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-md">
              <div className="flex items-start gap-sm">
                <span
                  className="material-symbols-outlined text-[20px] text-on-ai-container shrink-0"
                  aria-hidden="true"
                >
                  auto_awesome
                </span>
                <div className="flex flex-col gap-xs">
                  <span className="font-label text-label-md text-on-ai-container">
                    Guided Practice Cue
                  </span>
                  <p className="font-body text-body-sm text-on-surface">
                    {activeCard.cue}
                  </p>
                </div>
              </div>
            </div>
          ) : null}
        </section>

        {/* RIGHT PANEL: Real-Time Transcript & AI Examiner Dialogue */}
        <aside className="lg:col-span-5 bg-surface border-t lg:border-t-0 lg:border-l border-border p-lg md:p-xl flex flex-col justify-between gap-lg">
          <div className="flex flex-col gap-lg">
            <div className="flex items-center justify-between gap-sm pb-md border-b border-border">
              <div className="flex flex-col">
                <h2 className="font-title text-title-lg text-on-surface">
                  Live Transcript
                </h2>
                <span className="font-label text-label-sm text-on-surface-secondary">
                  Real-time speech & inline notes
                </span>
              </div>
              <span className="px-sm py-xs rounded-full bg-success-container text-on-success-container font-label text-label-sm tabular-nums whitespace-nowrap">
                132 wpm · Clear pace
              </span>
            </div>

            {errorMsg ? (
              <div className="p-md rounded-md bg-error-container border border-border font-body text-body-sm text-on-error-container">
                {errorMsg}
              </div>
            ) : null}

            <div className="flex flex-col gap-md">
              {turns.map((turn) =>
                turn.speaker === "examiner" ? (
                  <div
                    key={turn.id}
                    className="p-md rounded-md bg-background border border-border flex flex-col gap-xs"
                  >
                    <div className="flex items-center justify-between gap-sm">
                      <span className="font-label text-label-sm text-primary">
                        Examiner (Oliver)
                      </span>
                      <span className="font-label text-label-sm text-on-surface-secondary tabular-nums">
                        {turn.time}
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-on-surface">
                      {turn.text}
                    </p>
                  </div>
                ) : (
                  <div
                    key={turn.id}
                    className="p-md rounded-md bg-primary-container border border-border flex flex-col gap-sm"
                  >
                    <div className="flex items-center justify-between gap-sm">
                      <span className="font-label text-label-sm text-on-primary-container">
                        You ({profile.name.split(" ")[0]})
                      </span>
                      <span className="font-label text-label-sm text-on-primary-container tabular-nums">
                        {turn.time}
                      </span>
                    </div>
                    <p className="font-body text-body-md text-on-surface text-pretty leading-relaxed">
                      {turn.text}
                    </p>
                    {turn.tags && turn.tags.length > 0 ? (
                      <div className="flex flex-wrap gap-xs pt-xs">
                        {turn.tags.map((tag) => (
                          <span
                            key={tag.text}
                            className={`px-sm py-xs rounded-full font-label text-label-sm ${
                              tag.tone === "success"
                                ? "bg-surface text-on-success-container"
                                : "bg-warning-container text-on-warning-container"
                            }`}
                          >
                            {tag.text}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                )
              )}

              <div className="p-md rounded-md bg-background border border-border flex flex-col gap-xs">
                <div className="flex items-center justify-between gap-sm">
                  <span className="font-label text-label-sm text-on-surface-secondary">
                    Earlier · Part 1
                  </span>
                  <span className="font-label text-label-sm text-on-surface-secondary">
                    3 turns saved
                  </span>
                </div>
                <p className="font-body text-body-sm text-on-surface-secondary">
                  "Do you prefer studying in libraries or cafes?" — Answered in 34s with strong lexical variety.
                </p>
              </div>
            </div>
          </div>

          {/* Interactive Response Input for AI Examiner Follow-up */}
          <form
            onSubmit={handleSubmitTurn}
            className="flex flex-col gap-sm pt-md border-t border-border"
          >
            <label
              htmlFor="speaking-turn-input"
              className="font-label text-label-sm text-on-surface-secondary"
            >
              Respond to Oliver for AI follow-up
            </label>
            <div className="flex items-center gap-xs">
              <input
                id="speaking-turn-input"
                type="text"
                value={spokenInput}
                onChange={(e) => setSpokenInput(e.target.value)}
                placeholder="Type your response or continuation..."
                className="flex-1 min-w-0 rounded border border-border bg-background px-md py-sm font-body text-body-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-md py-sm rounded bg-primary text-on-primary font-label text-label-md hover:opacity-95 disabled:opacity-60 shrink-0 whitespace-nowrap"
              >
                {submitting ? "..." : "Send"}
              </button>
            </div>
          </form>
        </aside>
      </main>
    </div>
  );
}
