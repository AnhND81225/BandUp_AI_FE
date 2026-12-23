import { useEffect, useRef, useState } from "react";
import { AudioLines, BookOpen, Target } from "lucide-react";
import type { SpeechResult } from "../../services/speaking";
import type { Feedback } from "../../services/assessment";
import { tr } from "../../i18n";
import "./speaking-review.css";

export function RecordingPlayback({
  url,
  result,
  vi,
}: {
  url?: string;
  result?: SpeechResult | null;
  vi: boolean;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const [active, setActive] = useState(-1);
  const [failed, setFailed] = useState(false);
  const words = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const list = words.current;
    const token = list?.children[active] as HTMLElement | undefined;
    if (!list || !token || audio.current?.paused) return;
    if (
      token.offsetTop < list.scrollTop ||
      token.offsetTop + token.offsetHeight > list.scrollTop + list.clientHeight
    ) {
      list.scrollTop = token.offsetTop - list.clientHeight / 2;
    }
  }, [active]);
  async function play(start: number) {
    const el = audio.current;
    if (!el) return;
    try {
      el.currentTime = start;
      await el.play();
    } catch {
      setFailed(true);
    }
  }
  return (
    <>
      {url && (
        <audio
          ref={audio}
          className="w-full min-w-0"
          controls
          preload="metadata"
          src={url}
          aria-label={tr("Saved private recording")}
          onError={() => setFailed(true)}
          onPlaying={() => setFailed(false)}
          onEnded={() => setActive(-1)}
          onTimeUpdate={(e) => {
            const time = e.currentTarget.currentTime;
            if (result) setActive(result.words.findIndex((w) => w.start <= time && time < w.end));
          }}
        />
      )}
      {failed && (
        <p role="alert">
          {vi
            ? "Chưa phát được bản ghi. Hãy làm mới phiên và thử lại."
            : "Cannot play the recording. Refresh the session and try again."}
        </p>
      )}
      {result && (
        <section className="speech-analysis">
          <h2>
            <AudioLines size={19} aria-hidden />
            {vi ? "Bản chép lời gốc" : "Original transcript"}
          </h2>
          {result.providerMode === "SIMULATED" && (
            <strong>{tr("Synthetic test transcript — no real speech recognition.")}</strong>
          )}
          <dl className="speech-metrics">
            <div>
              <dt>{vi ? "Thời lượng" : "Duration"}</dt>
              <dd>{result.durationSeconds.toFixed(1)} s</dd>
            </div>
            <div>
              <dt>{vi ? "Số từ nhận dạng mỗi phút" : "Recognized words/min"}</dt>
              <dd>{result.wordsPerMinute.toFixed(1)}</dd>
            </div>
            <div>
              <dt>{vi ? "Độ tin cậy nhận dạng" : "Recognition confidence"}</dt>
              <dd>{Math.round(result.confidence * 100)}%</dd>
            </div>
          </dl>
          {result.uncertain && (
            <p role="status">
              {tr(
                "Some words are uncertain. Listen again and correct the transcript before confirming.",
              )}
            </p>
          )}
          {url && result.words.length > 0 ? (
            <>
              <p>
                {vi
                  ? "Chọn một từ để nghe từ vị trí đó."
                  : "Select a word to listen from that point."}
              </p>
              <div className="speech-words" ref={words}>
                {result.words.map((word, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-current={active === i ? "true" : undefined}
                    title={word.start.toFixed(2) + "s"}
                    onClick={() => void play(word.start)}
                  >
                    {word.text}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <p className="whitespace-pre-wrap">{result.transcript}</p>
          )}
          <details>
            <summary>{tr("Original transcript and word timestamps")}</summary>
            <p>{result.transcript}</p>
            <ol>
              {result.words.map((w, i) => (
                <li key={i}>
                  {w.start.toFixed(2)}–{w.end.toFixed(2)}s · {w.text}{" "}
                  {tr("· recognition confidence")} {Math.round(w.confidence * 100)}%
                </li>
              ))}
            </ol>
          </details>
          <small>
            {result.notice} {result.timingNotice}
          </small>
        </section>
      )}
    </>
  );
}

export function SpeakingFeedback({
  result,
  vi,
  followUp,
}: {
  result: Feedback;
  vi: boolean;
  followUp: boolean;
}) {
  return (
    <section className="speech-feedback" aria-label={tr("Saved speaking language feedback")}>
      <div className="speech-summary">
        <span className="speech-caption">
          {result.providerMode === "SIMULATED"
            ? vi
              ? "Phản hồi mô phỏng"
              : "Synthetic fixture feedback"
            : vi
              ? "Nhận xét tham khảo dựa trên bản chép lời"
              : "Provisional transcript-based feedback"}
        </span>
        <h2>
          {followUp
            ? vi
              ? "Câu hỏi tiếp theo"
              : "Follow-up question"
            : vi
              ? "Nhận xét ngôn ngữ"
              : "Language feedback"}
        </h2>
        <p className="whitespace-pre-wrap">{result.reply}</p>
        {result.summary && result.summary !== result.reply && <p>{result.summary}</p>}
        {result.uncertainty && <small>{result.uncertainty}</small>}
      </div>
      <div className="speech-next">
        {result.nextAction && (
          <>
            <h3>
              <Target size={18} aria-hidden />
              {vi ? "Bước tiếp theo" : "Next step"}
            </h3>
            <p>{result.nextAction}</p>
          </>
        )}
        <details>
          <summary>
            <BookOpen size={16} aria-hidden /> {vi ? "Nguồn tham khảo" : "Sources"} (
            {result.citations.length})
          </summary>
          {result.citations.map((c, i) => (
            <blockquote key={i}>
              <strong>{c.label}</strong>
              <p>“{c.quote}”</p>
              <small>{c.attribution}</small>
            </blockquote>
          ))}
        </details>
      </div>
    </section>
  );
}
