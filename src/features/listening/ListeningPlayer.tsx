import { tr } from "../../i18n";
import {
  Headphones,
  SkipBack,
  SkipForward,
  Mic,
  Pause,
  Play,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import "./listening.css";
import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from "react";
import { startRecording, type Recording } from "../speaking/recording";
export type Cue = { startMs: number; endMs: number; text: string };
export type Replay = { play: (index: number) => void };
export function validTranscript(rows: Cue[] | undefined, duration: number) {
  return (
    Array.isArray(rows) &&
    rows.length > 0 &&
    rows.length <= 80 &&
    rows.every(
      (row, i) =>
        Number.isInteger(row.startMs) &&
        Number.isInteger(row.endMs) &&
        row.startMs >= (i ? rows[i - 1].endMs : 0) &&
        row.endMs > row.startMs &&
        row.endMs <= duration &&
        row.text.length <= 500 &&
        row.text.trim(),
    )
  );
}
function clock(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
}
function Track({
  src,
  label,
  audio,
  onTime,
  onPause,
  onPlaying,
  showWave = false,
}: {
  src: string;
  label: string;
  audio: React.RefObject<HTMLAudioElement | null>;
  onTime?: (time: number) => void;
  onPause?: () => void;
  onPlaying?: () => void;
  showWave?: boolean;
}) {
  const [duration, setDuration] = useState(0),
    [position, setPosition] = useState(0),
    [playing, setPlaying] = useState(false),
    [muted, setMuted] = useState(false),
    [error, setError] = useState(false);
  const Icon = playing ? Pause : Play;
  function toggle() {
    const el = audio.current;
    if (!el) return;
    if (!el.paused) {
      el.pause();
      return;
    }
    if (el.error) el.load();
    el.play().catch((e) => {
      if (e.name !== "AbortError") setError(true);
    });
  }
  return (
    <div className="listen-track">
      <audio
        ref={audio}
        aria-label={label}
        src={src}
        preload="metadata"
        onDurationChange={({ currentTarget: el }) => {
          if (Number.isFinite(el.duration)) setDuration(el.duration);
        }}
        onTimeUpdate={({ currentTarget: el }) => {
          setPosition(el.currentTime);
          onTime?.(el.currentTime);
        }}
        onPlaying={({ currentTarget: el }) => {
          el.closest(".listening-panel")
            ?.querySelectorAll("audio")
            .forEach((other) => {
              if (other !== el) other.pause();
            });
          setPlaying(true);
          setError(false);
          onPlaying?.();
        }}
        onPause={() => {
          setPlaying(false);
          onPause?.();
        }}
        onError={() => setError(true)}
      />
      <button
        className="listen-toggle"
        aria-label={tr(playing ? "Pause" : "Play") + " " + label}
        onClick={toggle}
      >
        <Icon size={18} fill="currentColor" />
      </button>
      <div className="listen-scrub">
        {showWave && (
          <div className="flex items-center h-10 gap-[2px]" aria-hidden>
            {Array.from({ length: 48 }, (_, i) => (
              <span
                key={i}
                className="flex-1 rounded-full"
                style={{
                  height: 28 + Math.round(Math.abs(Math.sin(i * 0.72 + 0.8)) * 68) + "%",
                  background: duration && i / 47 <= position / duration ? "#5b7cf0" : "#d8e3f2",
                }}
              />
            ))}
          </div>
        )}
        <input
          type="range"
          aria-label={tr("Seek") + " " + label}
          min={0}
          max={duration}
          step={0.05}
          style={
            {
              "--played": (duration ? (100 * position) / duration : 0) + "%",
            } as React.CSSProperties
          }
          value={position}
          disabled={!duration}
          aria-valuetext={clock(position) + " " + tr("of") + " " + clock(duration)}
          onChange={(e) => {
            if (audio.current) {
              setPosition(e.target.valueAsNumber);
              audio.current.currentTime = e.target.valueAsNumber;
            }
          }}
        />
        <div className="listen-times">
          <span>{clock(position)}</span>
          <span>{clock(duration)}</span>
        </div>
      </div>
      <button
        className="listen-volume"
        aria-label={tr(muted ? "Unmute" : "Mute") + " " + label}
        onClick={() => {
          if (audio.current) audio.current.muted = !muted;
          setMuted(!muted);
        }}
      >
        {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
      </button>
      {error && <div role="alert">{tr("Audio unavailable. Press play to retry.")}</div>}
    </div>
  );
}
export function ListeningPlayer({
  id,
  versionId,
  cues,
  title,
  exam = false,
  children,
  player,
}: {
  id: string;
  versionId: string;
  cues?: Cue[];
  title?: string;
  exam?: boolean;
  children?: ReactNode;
  player: Ref<Replay>;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const [error, setError] = useState("");
  const [speed, setSpeed] = useState(1);
  const [active, setActive] = useState(-1);
  const stopAt = useRef<number | null>(null);
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  function checkEnd() {
    const el = audio.current;
    if (!el || el.paused || stopAt.current === null) return;
    if (el.currentTime >= stopAt.current) {
      el.pause();
      el.currentTime = stopAt.current;
      stopAt.current = null;
    } else frame.current = requestAnimationFrame(checkEnd);
  }
  function play(index: number) {
    const el = audio.current,
      cue = cues?.[index];
    if (!el || !cue) return;
    el.pause();
    el.currentTime = cue.startMs / 1000;
    stopAt.current = cue.endMs / 1000;
    el.play().catch(() => setError("Could not replay this clip. Try the audio controls."));
  }
  useImperativeHandle(player, () => ({ play }));
  return (
    <>
      <section className="listen-original">
        <div className="listen-heading">
          <span>
            {title || (
              <>
                <Headphones size={17} />
                {tr("Original audio")}
              </>
            )}
          </span>
          {!exam && (
            <div className="listen-skip">
              {([-10, 10] as const).map((delta) => (
                <button
                  key={delta}
                  type="button"
                  aria-label={tr(delta < 0 ? "Back 10 seconds" : "Forward 10 seconds")}
                  onClick={() => {
                    const el = audio.current;
                    if (!el || !Number.isFinite(el.duration)) return;
                    stopAt.current = null;
                    el.currentTime = Math.max(0, Math.min(el.duration, el.currentTime + delta));
                  }}
                >
                  {delta < 0 ? <SkipBack size={16} /> : <SkipForward size={16} />}
                </button>
              ))}
            </div>
          )}
          {exam ? (
            <select
              aria-label={tr("Playback speed")}
              defaultValue="1"
              onChange={(e) => {
                if (audio.current) audio.current.playbackRate = Number(e.target.value);
              }}
            >
              {[0.5, 0.75, 1, 1.25, 1.5, 2].map((rate) => (
                <option key={rate} value={rate}>
                  {rate}×
                </option>
              ))}
            </select>
          ) : (
            <div className="listen-rates" role="group" aria-label={tr("Playback speed")}>
              {[0.75, 1, 1.25].map((rate) => (
                <button
                  type="button"
                  key={rate}
                  aria-pressed={speed === rate}
                  onClick={() => {
                    if (audio.current) {
                      audio.current.playbackRate = rate;
                      setSpeed(rate);
                    }
                  }}
                >
                  {rate}×
                </button>
              ))}
            </div>
          )}
        </div>
        <Track
          audio={audio}
          showWave={!exam}
          label={tr("Listening recording")}
          src={
            "/api/v1/content/items/" +
            encodeURIComponent(id) +
            "/audio?versionId=" +
            encodeURIComponent(versionId)
          }
          onPlaying={() => {
            setError("");
            cancelAnimationFrame(frame.current);
            checkEnd();
          }}
          onTime={(time) =>
            setActive(
              audio.current?.paused
                ? -1
                : (cues?.findIndex((c) => time * 1000 >= c.startMs && time * 1000 < c.endMs) ?? -1),
            )
          }
          onPause={() => {
            setActive(-1);
            if (audio.current?.paused) stopAt.current = null;
          }}
        />
      </section>
      {!exam && (
        <article className="ui-surface reading-stack reading-passage">
          {children}
          {error && <p role="alert">{error}</p>}
          {cues ? (
            <>
              <section className="listen-lines">
                <h3>{tr("Transcript")}</h3>
                {cues.map((cue, i) => (
                  <button
                    key={cue.startMs}
                    aria-current={active === i ? "true" : undefined}
                    aria-label={tr("Replay segment") + " " + (i + 1) + ", " + cue.text}
                    onClick={() => play(i)}
                  >
                    <span>
                      <Play size={12} fill="currentColor" />
                      {clock(cue.startMs / 1000)}
                      {cue.startMs % 1000
                        ? "." +
                          String(cue.startMs % 1000)
                            .padStart(3, "0")
                            .replace(/0+$/, "")
                        : ""}
                    </span>
                    {cue.text}
                  </button>
                ))}
              </section>
              <Shadowing />
            </>
          ) : (
            <small>{tr("Submit your answers to unlock the transcript and shadowing.")}</small>
          )}
        </article>
      )}
      {exam && error && <p role="alert">{error}</p>}
    </>
  );
}
function Shadowing() {
  const [consent, setConsent] = useState(false);
  return (
    <div className="listen-shadow">
      <h3>
        <Mic size={18} />
        {tr("Shadowing")}
      </h3>
      <label>
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>{tr("I agree to record my voice for playback on this device only.")}</span>
      </label>
      {consent && <Recorder />}
    </div>
  );
}
function Recorder() {
  const voice = useRef<HTMLAudioElement>(null);
  const [url, setUrl] = useState(""),
    [error, setError] = useState("");
  const [state, setState] = useState<"idle" | "starting" | "recording" | "saving">("idle");
  const recording = useRef<Recording | null>(null);
  const request = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      request.current?.abort();
      recording.current?.cancel();
    },
    [],
  );
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  async function record() {
    const c = new AbortController();
    request.current = c;
    setState("starting");
    setError("");
    try {
      const active = await startRecording(c.signal);
      recording.current = active;
      if (c.signal.aborted) active.cancel();
      else setState("recording");
      const blob = await active.finished;
      if (!c.signal.aborted) setUrl(URL.createObjectURL(blob));
    } catch (e) {
      if (!c.signal.aborted) setError((e as Error).message);
    } finally {
      recording.current = null;
      if (!c.signal.aborted) setState("idle");
    }
  }
  return (
    <div className="reading-stack">
      {error && <p role="alert">{error}</p>}
      {url ? (
        <>
          <div className="listen-own">
            <strong>{tr("Your recording")}</strong>
            <Track src={url} label={tr("Your voice")} audio={voice} />
          </div>
          <button className="listen-delete" onClick={() => setUrl("")}>
            <Trash2 size={15} />
            {tr("Discard recording")}
          </button>
        </>
      ) : (
        <button
          className="listen-record"
          disabled={state === "starting" || state === "saving"}
          onClick={() => {
            if (state === "idle") void record();
            else {
              setState("saving");
              recording.current?.stop();
            }
          }}
        >
          {state === "recording" ? <Square size={14} fill="currentColor" /> : <Mic size={16} />}
          {state === "idle"
            ? tr("Record my voice")
            : state === "recording"
              ? tr("Stop recording")
              : state === "starting"
                ? "Waiting for microphone…"
                : "Preparing playback…"}
        </button>
      )}
    </div>
  );
}
