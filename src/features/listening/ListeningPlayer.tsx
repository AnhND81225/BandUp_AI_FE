import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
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
export function ListeningPlayer({
  id,
  versionId,
  cues,
  player,
}: {
  id: string;
  versionId: string;
  cues?: Cue[];
  player: Ref<Replay>;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const [error, setError] = useState("");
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
      <audio
        className="w-full min-w-0"
        controls
        aria-label="Listening recording"
        ref={audio}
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
        onError={() => setError("Recording unavailable. Reload to retry.")}
        onPause={() => {
          if (audio.current?.paused) stopAt.current = null;
        }}
      />
      {error && <p role="alert">{error}</p>}
      {cues ? (
        <>
          <h3 className="font-semibold">Transcript</h3>
          {cues.map((cue, i) => (
            <div key={cue.startMs}>
              <button
                className="ui-button"
                aria-label={"Replay segment " + (i + 1)}
                onClick={() => play(i)}
              >
                ▶ {cue.startMs / 1000}s
              </button>{" "}
              {cue.text}
            </div>
          ))}
          <Shadowing />
        </>
      ) : (
        <small>Submit your answers to unlock the transcript and shadowing.</small>
      )}
    </>
  );
}
function Shadowing() {
  const [consent, setConsent] = useState(false);
  return (
    <div className="reading-evidence">
      <h3 className="font-semibold">Shadowing</h3>
      <label>
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> I
        agree to record my voice on this device for playback only.
      </label>
      {consent && <Recorder />}
    </div>
  );
}
function Recorder() {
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
          <audio controls className="w-full min-w-0" aria-label="Your voice" src={url} />
          <button className="ui-button" onClick={() => setUrl("")}>
            Discard recording
          </button>
        </>
      ) : (
        <button
          className="ui-button"
          disabled={state === "starting" || state === "saving"}
          onClick={() => {
            if (state === "idle") void record();
            else {
              setState("saving");
              recording.current?.stop();
            }
          }}
        >
          {state === "idle"
            ? "Record my voice"
            : state === "recording"
              ? "Stop recording"
              : state === "starting"
                ? "Waiting for microphone…"
                : "Preparing playback…"}
        </button>
      )}
    </div>
  );
}
