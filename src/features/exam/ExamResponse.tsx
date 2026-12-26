import { tr } from "../../i18n";
import { useEffect, useRef, useState } from "react";
import { startRecording, type Recording } from "../speaking/recording";
import { saveVoiceMedia } from "../../services/speaking";
type ResponseData = { writing?: string; mediaId?: string };
export function ExamResponse({
  id,
  speaking,
  saved,
  disabled,
  savingDraft,
  onChange,
}: {
  id: string;
  speaking: boolean;
  saved: ResponseData;
  disabled: boolean;
  savingDraft: boolean;
  onChange: (value: ResponseData, submit: boolean) => Promise<void>;
}) {
  const [text, setText] = useState(saved.writing ?? "");
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<"idle" | "starting" | "recording" | "saving">("idle");
  const [error, setError] = useState("");
  const recorder = useRef<Recording | null>(null);
  const controller = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      controller.current?.abort();
      recorder.current?.cancel();
    },
    [],
  );
  // The room clock re-renders every second. It must not restart the debounce.
  const save = useRef(onChange);
  useEffect(() => {
    save.current = onChange;
  }, [onChange]);
  const dirty = text !== (saved.writing ?? "") && !!(text.trim() || saved.writing);
  useEffect(() => {
    if (speaking || disabled || !dirty) return;
    const timer = window.setTimeout(() => void save.current({ writing: text }, false), 800);
    return () => window.clearTimeout(timer);
  }, [speaking, disabled, dirty, text]);
  async function record() {
    const c = new AbortController();
    controller.current = c;
    setState("starting");
    setError("");
    try {
      const recording = await startRecording(c.signal);
      recorder.current = recording;
      setState("recording");
      const blob = await recording.finished;
      c.signal.throwIfAborted();
      setState("saving");
      const digest = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
      const sha = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join(
        "",
      );
      c.signal.throwIfAborted();
      const media = await saveVoiceMedia(id, { blob, id: crypto.randomUUID(), sha });
      if (media.state !== "READY" || media.session_id !== id)
        throw new Error("Recording not confirmed.");
      c.signal.throwIfAborted();
      await onChange({ mediaId: media.id }, false);
    } catch (e) {
      if (!c.signal.aborted) setError((e as Error).message);
    } finally {
      recorder.current = null;
      setState("idle");
    }
  }
  return (
    <fieldset className="reading-stack" disabled={disabled && !savingDraft}>
      {speaking ? (
        <>
          <legend>{tr("Discuss the topic aloud in your own words")}</legend>
          <p>
            {tr(
              "Speak for up to three minutes. Stop to save before time runs out. Your recording is unscored.",
            )}
          </p>
          {!saved.mediaId && (
            <>
              <label>
                <input
                  type="checkbox"
                  disabled={state !== "idle"}
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                />{" "}
                {tr(
                  "I consent to private audio storage and provider processing under the voice policy.",
                )}
              </label>
              {state === "recording" ? (
                <button className="ui-button" onClick={() => recorder.current?.stop()}>
                  {tr("Stop and save recording")}
                </button>
              ) : (
                <button
                  className="ui-button"
                  disabled={!consent || state !== "idle"}
                  onClick={record}
                >
                  {state === "idle"
                    ? "Record response"
                    : state === "starting"
                      ? "Starting microphone…"
                      : "Saving recording…"}
                </button>
              )}
            </>
          )}
          {error && <p role="alert">{error}</p>}
        </>
      ) : (
        <>
          <label>
            {tr("Your essay")}
            <textarea
              className="ui-control w-full"
              rows={12}
              value={text}
              maxLength={10000}
              onChange={(e) => setText(e.target.value)}
            />
          </label>
          <p>
            {text.trim() ? text.trim().split(/\s+/).length : 0} {tr("words ·")}{" "}
            {dirty ? "Unsaved edits" : "No unsaved edits"}
          </p>
          <button
            className="ui-button"
            disabled={disabled}
            onClick={() => onChange({ writing: text }, false)}
          >
            {tr("Save essay")}
          </button>
        </>
      )}
      <button
        className="ui-button"
        disabled={disabled || state !== "idle"}
        onClick={() => onChange(speaking ? { mediaId: saved.mediaId } : { writing: text }, true)}
      >
        {speaking ? (saved.mediaId ? "Finish exam" : "Skip Speaking and finish") : "Submit Writing"}
      </button>
    </fieldset>
  );
}
