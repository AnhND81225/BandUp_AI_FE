import { LibrarySearch } from "../learning/LibrarySearch";
import { useEffect, useState } from "react";
import { Mic, Square, RotateCcw } from "lucide-react";
import { SPEAKING_SCENARIOS } from "./speakingScenarios";
import { StudioHeading } from "../../components/layout/StudioHeading";
import { useAppStore } from "../../store/useAppStore";
import { t } from "../../data/studyCopy";
export function SpeakingTimer() {
  const { vietnamese } = useAppStore();
  const lang = vietnamese ? "vi" : "en";
  const [query, setQuery] = useState("");
  const [part, setPart] = useState("");
  const topics = SPEAKING_SCENARIOS.filter(
    (sc) =>
      (!part || sc.part === part) &&
      [sc.title, ...sc.cues].some((text) =>
        t(text, lang).toLowerCase().includes(query.trim().toLowerCase()),
      ),
  );
  const [selectedId, setSelectedId] = useState(SPEAKING_SCENARIOS[0].id);
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [finished, setFinished] = useState(false);
  const [showOutline, setShowOutline] = useState(false);

  const scenario = topics.find((s) => s.id === selectedId) ?? topics[0] ?? SPEAKING_SCENARIOS[0];

  useEffect(() => {
    if (!running) return;
    const start = performance.now();
    const id = window.setInterval(() => {
      const seconds = Math.floor((performance.now() - start) / 1000);
      setElapsed(Math.min(seconds, scenario.speakSec));
      if (seconds >= scenario.speakSec) {
        setRunning(false);
        setFinished(true);
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [running, scenario.speakSec]);

  const selectScenario = (id: string) => {
    setSelectedId(id);
    setRunning(false);
    setElapsed(0);
    setFinished(false);
    setShowOutline(false);
  };

  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;

  return (
    <div className="speaking-timer">
      <div className="mb-6 border-b border-[#0b1d3a]/8 pb-5">
        <StudioHeading
          title={lang === "vi" ? "Luyện nói" : "Speaking Studio"}
          subtitle={topics.length ? scenario.part : vietnamese ? "Chủ đề" : "Topics"}
        />
      </div>
      <div className="library-controls">
        <LibrarySearch
          disabled={running}
          value={query}
          onChange={(v) => {
            setQuery(v);
            selectScenario("");
          }}
        />
        <select
          disabled={running}
          aria-label={vietnamese ? "Phần thi" : "Speaking part"}
          value={part}
          onChange={(e) => {
            setPart(e.target.value);
            selectScenario("");
          }}
        >
          <option value="">{vietnamese ? "Tất cả các phần" : "All parts"}</option>
          {["Part 1", "Part 2", "Part 3"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </div>
      {!topics.length ? (
        <p role="status">{vietnamese ? "Không tìm thấy chủ đề." : "No matching topics."}</p>
      ) : (
        <>
          <div className="mb-8 grid gap-4 md:grid-cols-3">
            {topics.map((sc) => {
              const active = sc.id === scenario.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  disabled={running}
                  onClick={() => selectScenario(sc.id)}
                  aria-pressed={active}
                  className={`cursor-pointer rounded-[22px] p-5 text-left transition-all ${
                    active
                      ? "bg-[#edf4ff] text-[#0b1d3a] shadow-[0_14px_34px_-24px_rgba(91,124,240,0.35)] ring-1 ring-[#5b7cf0]/45"
                      : "bg-white text-[#0b1d3a] ring-1 ring-[#0b1d3a]/8 hover:bg-[#f7f9fc]"
                  }`}
                >
                  <p className="text-[12px] font-medium text-[#5b7cf0] tabular-nums">
                    {sc.part} · {sc.speakSec}s
                  </p>
                  <p className="mt-2 text-[15px] font-medium leading-[1.38]">{t(sc.title, lang)}</p>
                </button>
              );
            })}
          </div>

          {/* Active Cue Card & Recording Stage */}
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="rounded-[28px] bg-white p-6 ring-1 ring-[#0b1d3a]/6 sm:p-8 lg:col-span-6">
              <p className="text-[12.5px] font-medium text-[#5b7cf0]">{scenario.part}</p>
              <h2 className="mt-2 text-[24px] font-normal leading-[1.2] tracking-[-0.025em] text-[#0b1d3a]">
                {t(scenario.title, lang)}
              </h2>
              <ul className="mt-6 space-y-3 text-[15px] leading-[1.5] text-[#1d2f4f]">
                {scenario.cues.map((cue, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#5b7cf0]" />
                    <span>{t(cue, lang)}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8 border-t border-[#0b1d3a]/8 pt-5">
                <button
                  type="button"
                  onClick={() => setShowOutline((v) => !v)}
                  className="cursor-pointer rounded-full bg-[#eef4fb] px-4 py-2 text-[13.5px] font-medium text-[#0b1d3a] transition-colors hover:bg-[#e1ecf9]"
                >
                  {showOutline
                    ? lang === "vi"
                      ? "Ẩn mở bài tham khảo"
                      : "Hide sample opener"
                    : lang === "vi"
                      ? "Xem mở bài tham khảo"
                      : "Show sample opener"}
                </button>
                {showOutline && (
                  <p className="mt-3 rounded-2xl bg-[#f7f9fc] p-4 text-[14.5px] leading-[1.6] text-[#1d2f4f]">
                    {scenario.sampleOutline}
                  </p>
                )}
              </div>
            </section>

            <section className="flex flex-col items-center justify-center rounded-[28px] bg-gradient-to-br from-[#f3f9ff] via-white to-[#edf4ff] p-8 text-center text-[#0b1d3a] shadow-[0_18px_46px_-30px_rgba(11,29,58,0.16)] ring-1 ring-[#0b1d3a]/8 lg:col-span-6">
              <p className="text-[13px] text-[#52627c]">
                {running
                  ? lang === "vi"
                    ? "Đang ghi nhịp nói..."
                    : "Session running..."
                  : finished
                    ? lang === "vi"
                      ? "Đã hoàn thành lượt luyện tập"
                      : "Practice run completed"
                    : lang === "vi"
                      ? "Nhấn micro để bắt đầu đếm giờ nói"
                      : "Tap the microphone to begin timing"}
              </p>

              <p
                role="timer"
                className="mt-3 text-[54px] font-normal leading-none tracking-[-0.03em] text-[#0b1d3a] tabular-nums"
              >
                {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
              </p>

              <div className="my-9 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => {
                    if (running) {
                      setRunning(false);
                      setFinished(true);
                    } else {
                      setElapsed(0);
                      setFinished(false);
                      setRunning(true);
                    }
                  }}
                  className={`relative flex h-24 w-24 cursor-pointer items-center justify-center rounded-full shadow-[0_18px_36px_-14px_rgba(11,29,58,0.3)] transition-transform hover:scale-105 ${
                    running
                      ? "bg-[#2fe0d0] text-[#0b1d3a] ring-[12px] ring-[#8fd5f1]/45"
                      : "bg-[#0b1d3a] text-white ring-[10px] ring-[#d2daff]/50"
                  }`}
                  aria-label={
                    running
                      ? vietnamese
                        ? "Dừng đồng hồ"
                        : "Stop timer"
                      : vietnamese
                        ? "Bắt đầu đếm giờ"
                        : "Start timer"
                  }
                >
                  {running ? <Square className="h-7 w-7" /> : <Mic className="h-8 w-8" />}
                </button>
              </div>

              <p className="text-[13px] text-[#52627c] tabular-nums">
                {scenario.prepSec}s / {scenario.speakSec}s
              </p>

              {finished && (
                <button
                  type="button"
                  onClick={() => {
                    setElapsed(0);
                    setFinished(false);
                  }}
                  className="mt-6 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#eef4fb] px-4 py-2 text-[13px] font-medium text-[#0b1d3a] transition-colors hover:bg-[#e1ecf9]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{lang === "vi" ? "Nói lại lượt khác" : "Try again"}</span>
                </button>
              )}
            </section>
          </div>
        </>
      )}{" "}
    </div>
  );
}
