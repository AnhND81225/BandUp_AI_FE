import { ActionPillButton } from "../../components/common/ActionPillButton";
import { useEffect, useRef, useState } from "react";
import { useSessionSubject } from "../auth/AuthGate";
import { api, ApiError } from "../../services/api";
import { commandKey } from "../../services/ai";
import type { AiJob } from "../../services/ai";
import {
  getVoiceMedia,
  validateVoiceMedia,
  getVoiceSession,
  listVoiceSessions,
  mediaPath,
  speechJob,
  voiceEvaluation,
  type SpeechJob,
  type VoiceMedia,
  type VoiceSession,
} from "../../services/speaking";
import { startRecording, type Recording } from "./recording";

export function RecordedSpeaking() {
  const subject = useSessionSubject();
  const [sessions, setSessions] = useState<
    { id: string; cue: VoiceSession["cue"]; state: string }[]
  >([]);
  const [voice, setVoice] = useState<VoiceSession | null>(null);
  const [skills, setSkills] = useState<{ id: string; label: string }[]>([]);
  const [skill, setSkill] = useState("grammar.agreement"),
    [topic, setTopic] = useState("");
  const [consent, setConsent] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [capability, setCapability] = useState(false),
    [recording, setRecording] = useState(false),
    [elapsed, setElapsed] = useState(0),
    [level, setLevel] = useState(0);
  const [blob, setBlob] = useState<Blob | null>(null),
    [preview, setPreview] = useState("");
  const [media, setMedia] = useState<VoiceMedia | null>(null),
    [speech, setSpeech] = useState<SpeechJob | null>(null);
  const [draft, setDraft] = useState(""),
    [edited, setEdited] = useState(false);
  const [snapshot, setSnapshot] = useState<string | null>(null),
    [evaluation, setEvaluation] = useState<AiJob | null>(null);
  const life = useRef(new AbortController()),
    recorder = useRef<Recording | null>(null);
  const captureAbort = useRef<AbortController | null>(null);
  const upload = useRef<{ blob: Blob; id: string; sha: string } | null>(null);
  const startIntent = useRef<{ body: string; key: string } | null>(null);
  const latestDirty = useRef(false);
  const confirmIntent = useRef<{ body: string; key: string } | null>(null);
  const [micStarting, setMicStarting] = useState(false);
  const style = "border border-border rounded p-md bg-background min-w-0 max-w-full";
  useEffect(() => {
    life.current = new AbortController();
    const signal = life.current.signal;
    Promise.allSettled([
      listVoiceSessions(signal).then(async (rows) => {
        if (signal.aborted) return;
        setSessions(rows);
        if (rows[0]) setVoice(await getVoiceSession(rows[0].id, signal));
      }),
      api<{ id: string; label: string }[]>("/content/skills", { signal }).then((rows) =>
        setSkills(rows.filter((s) => s.id.startsWith("grammar.") || s.id === "writing.cohesion")),
      ),
      api<{ configured: boolean }>("/ai/speech/capabilities", { signal }).then((value) =>
        setCapability(value.configured),
      ),
    ]).then((results) => {
      if (!signal.aborted) {
        const failure = results.find((r) => r.status === "rejected");
        if (failure?.status === "rejected") setError(failure.reason.message);
      }
    });
    return () => {
      life.current.abort();
      recorder.current?.cancel();
    };
  }, [subject]);
  useEffect(() => {
    if (!blob) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(blob);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [blob]);
  useEffect(() => {
    if (!recording) return;
    const timer = setInterval(() => {
      const r = recorder.current;
      if (r) {
        setElapsed((performance.now() - r.startedAt) / 1000);
        setLevel(r.level());
      }
    }, 100);
    return () => clearInterval(timer);
  }, [recording]);
  useEffect(() => {
    if (!media || !speech || !["QUEUED", "RUNNING"].includes(speech.state)) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      speechJob(media.id, controller.signal)
        .then((value) => {
          if (controller.signal.aborted) return;
          setSpeech(value);
          if (value?.result && !latestDirty.current) setDraft(value.result.transcript);
        })
        .catch((reason) => {
          if (!controller.signal.aborted) setError(reason.message);
        });
    }, 1800);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [media?.id, speech]);
  useEffect(() => {
    if (!snapshot || !evaluation || !["QUEUED", "RUNNING"].includes(evaluation.state)) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      voiceEvaluation(snapshot, controller.signal)
        .then(setEvaluation)
        .catch((reason) => {
          if (!controller.signal.aborted) setError(reason.message);
        });
    }, 1800);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [snapshot, evaluation]);
  async function action(work: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (reason) {
      if (!life.current.signal.aborted)
        setError(
          reason instanceof Error
            ? reason.message
            : "This action could not be confirmed. Refresh its saved state.",
        );
    } finally {
      if (!life.current.signal.aborted) setBusy(false);
    }
  }
  async function refresh() {
    const rows = await listVoiceSessions(life.current.signal);
    setSessions(rows);
    if (voice) setVoice(await getVoiceSession(voice.id, life.current.signal));
    setCapability((await api<{ configured: boolean }>("/ai/speech/capabilities")).configured);
    if (media) await loadMedia(media.id);
    if (snapshot) {
      setEvaluation(null);
      try {
        setEvaluation(await voiceEvaluation(snapshot));
      } catch (reason) {
        if (!(reason instanceof ApiError && reason.status === 404)) throw reason;
      }
    }
  }
  async function loadMedia(id: string) {
    let value = await getVoiceMedia(id);
    value = validateVoiceMedia(value);
    setMedia(value);
    latestDirty.current = false;
    setEdited(false);
    const job = await speechJob(id);
    setSpeech(job);
    setDraft(job?.result?.transcript ?? "");
  }
  async function create() {
    const body = JSON.stringify({ topic: topic.trim(), skillId: skill });
    if (startIntent.current?.body !== body)
      startIntent.current = { body, key: crypto.randomUUID() };
    const result = await api<{ id: string }>("/practice/speaking/voice-sessions", {
      method: "POST",
      headers: { "Idempotency-Key": startIntent.current.key },
      body,
    });
    setVoice(await getVoiceSession(result.id));
    setSessions(await listVoiceSessions());
    startIntent.current = null;
    setMedia(null);
    setSpeech(null);
    setBlob(null);
    setDraft("");
    setEvaluation(null);
    setSnapshot(null);
  }
  async function record() {
    setError("");
    setBlob(null);
    setElapsed(0);
    setLevel(0);
    setMicStarting(true);
    const pending = new AbortController();
    captureAbort.current = pending;
    const signal = AbortSignal.any([life.current.signal, pending.signal]);
    try {
      const value = await startRecording(signal);
      if (signal.aborted || captureAbort.current !== pending) {
        value.cancel();
        return;
      }
      recorder.current = value;
      setMicStarting(false);
      setRecording(true);
      value.finished
        .then((audio) => {
          if (!signal.aborted && captureAbort.current === pending) {
            setBlob(audio);
            upload.current = null;
          }
        })
        .catch((reason) => {
          if (!signal.aborted && captureAbort.current === pending) setError(reason.message);
        })
        .finally(() => {
          if (!life.current.signal.aborted && captureAbort.current === pending) {
            setRecording(false);
            setMicStarting(false);
            setLevel(0);
            recorder.current = null;
            captureAbort.current = null;
          }
        });
    } catch (reason) {
      if (life.current.signal.aborted || captureAbort.current !== pending) return;
      setMicStarting(false);
      setRecording(false);
      if (!pending.signal.aborted)
        setError(
          reason instanceof DOMException && reason.name === "NotAllowedError"
            ? "Microphone permission was denied. Allow it in browser settings or use text practice below."
            : reason instanceof Error
              ? reason.message
              : "The microphone is unavailable.",
        );
    }
  }
  function discard() {
    captureAbort.current?.abort();
    recorder.current?.cancel();
    setMicStarting(false);
    setRecording(false);
    setBlob(null);
  }
  async function save() {
    if (!blob || !voice) return;
    if (upload.current?.blob !== blob) {
      const digest = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
      upload.current = {
        blob,
        id: crypto.randomUUID(),
        sha: [...new Uint8Array(digest)].map((n) => n.toString(16).padStart(2, "0")).join(""),
      };
    }
    const request = upload.current;
    let value = await api<VoiceMedia>("/practice/media", {
      method: "POST",
      headers: { "Idempotency-Key": request.id },
      body: JSON.stringify({
        sessionId: voice.id,
        bytes: blob.size,
        sha256: request.sha,
        consentVersion: "voice-consent-v1",
      }),
    });
    value = validateVoiceMedia(value);
    setMedia(value);
    if (value.state === "CREATED" && value.uploadUrl)
      value = await api<VoiceMedia>(mediaPath(value.uploadUrl), {
        method: "PUT",
        headers: { "Content-Type": "audio/wav" },
        body: blob,
      });
    if (["CREATED", "UPLOADED"].includes(value.state))
      value = await api<VoiceMedia>(`/practice/media/${value.id}/complete`, { method: "POST" });
    value = validateVoiceMedia(value);
    setMedia(value);
    setBlob(null);
    setSpeech(null);
    setDraft("");
    latestDirty.current = false;
    setVoice(await getVoiceSession(voice.id));
  }
  async function transcribe() {
    if (!media) return;
    const job = await api<SpeechJob>("/ai/speech/jobs", {
      method: "POST",
      body: JSON.stringify({ mediaId: media.id }),
    });
    setSpeech(job);
    if (job.result) setDraft(job.result.transcript);
  }
  async function confirm() {
    if (!media || !voice) return;
    const body = JSON.stringify({
      mediaId: media.id,
      expectedVersion: voice.version,
      transcript: draft,
    });
    if (confirmIntent.current?.body !== body)
      confirmIntent.current = { body, key: crypto.randomUUID() };
    await api(`/practice/speaking/voice-sessions/${voice.id}/turns`, {
      method: "POST",
      headers: { "Idempotency-Key": confirmIntent.current.key },
      body,
    });
    setVoice(await getVoiceSession(voice.id));
  }
  async function freeze(phase: "FOLLOW_UP" | "FINAL") {
    if (!voice) return;
    setEvaluation(null);
    const body = JSON.stringify({ expectedVersion: voice.version, phase });
    const saved = await api<{ id: string }>(
      `/practice/speaking/voice-sessions/${voice.id}/snapshots`,
      {
        method: "POST",
        headers: {
          "Idempotency-Key": commandKey(`voice.freeze:${subject}:${voice.id}:${phase}`, body),
        },
        body,
      },
    );
    setSnapshot(saved.id);
    setVoice(await getVoiceSession(voice.id));
    setEvaluation(
      await api<AiJob>("/ai/speaking/evaluations", {
        method: "POST",
        body: JSON.stringify({ voiceSnapshotId: saved.id }),
      }),
    );
  }
  return (
    <section
      className="voice-workspace ui-surface bg-surface border border-border rounded-lg p-xl flex flex-col gap-md min-w-0"
      aria-label="Recorded speaking practice"
    >
      <h2 className="font-headline text-title-lg">Recorded speaking practice</h2>
      <p>
        Record a real turn, review its transcript, then request a grounded follow-up or language
        review. No pronunciation score or calibrated IELTS band is produced.
      </p>
      {error && <p role="alert">{error}</p>}
      <div className="flex flex-wrap gap-md items-center">
        <label htmlFor="voice-session">Saved voice session</label>
        <select
          id="voice-session"
          className={`ui-control ${style}`}
          value={voice?.id ?? ""}
          disabled={busy || recording || micStarting}
          onChange={(event) =>
            void action(async () => {
              const id = event.target.value;
              setVoice(id ? await getVoiceSession(id) : null);
              setMedia(null);
              setSpeech(null);
              setBlob(null);
              setEvaluation(null);
              setSnapshot(null);
            })
          }
        >
          <option value="">New personal topic</option>
          {sessions.map((s) => (
            <option key={s.id} value={s.id}>
              {s.cue.title} · {s.state.toLowerCase()}
            </option>
          ))}
        </select>
        <button
          className="ui-button"
          onClick={() => void action(refresh)}
          disabled={busy || recording || micStarting}
        >
          Refresh saved voice state
        </button>
      </div>
      {!voice ? (
        <>
          <label htmlFor="voice-topic">Your discussion topic</label>
          <textarea
            id="voice-topic"
            className={`ui-control ${style}`}
            value={topic}
            maxLength={500}
            onChange={(event) => setTopic(event.target.value)}
            placeholder="Describe a place you enjoy visiting, and explain why."
          />
          <label htmlFor="voice-skill">Language focus</label>
          <select
            id="voice-skill"
            className={`ui-control ${style}`}
            value={skill}
            onChange={(event) => setSkill(event.target.value)}
          >
            {skills.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <button
            className="ui-button"
            onClick={() => void action(create)}
            disabled={busy || !topic.trim() || !skills.some((s) => s.id === skill)}
          >
            Start voice session
          </button>
        </>
      ) : (
        <>
          <h3 className="font-headline text-title-md">{voice.cue.title}</h3>
          <p>{voice.cue.prompt}</p>
          <p className="text-sm">{voice.cue.notice}</p>
          <p role="status">
            Session {voice.state.toLowerCase()} · version {voice.version}
          </p>
          {voice.state === "OPEN" && (
            <>
              <label className="flex gap-sm items-start">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(event) => setConsent(event.target.checked)}
                  disabled={recording || micStarting || busy}
                />
                I consent to private audio storage and processing by Deepgram and transcript
                processing by OpenAI when requested. I can delete recordings. Provider retention is
                separate from local deletion.
              </label>
              <div className="flex flex-wrap gap-md">
                <ActionPillButton
                  onClick={() => void record()}
                  disabled={!consent || busy || recording || micStarting}
                >
                  Record a turn
                </ActionPillButton>
                <button
                  className="ui-button"
                  onClick={() => recorder.current?.stop()}
                  disabled={!recording}
                >
                  Stop recording
                </button>
                <button
                  className="ui-button"
                  onClick={discard}
                  disabled={!recording && !micStarting && !blob}
                >
                  Discard recording
                </button>
              </div>
              {micStarting && <p role="status">Waiting for microphone permission…</p>}
              {recording && (
                <div className="recording-status" role="status">
                  Recording · {Math.floor(elapsed)}s{" "}
                  <meter min={0} max={1} value={level} aria-label="Microphone input level" />
                </div>
              )}
              {preview && (
                <>
                  <audio
                    className="w-full min-w-0"
                    controls
                    src={preview}
                    aria-label="Unsaved recording preview"
                  />
                  <button
                    className="ui-button"
                    onClick={() => void action(save)}
                    disabled={busy || !consent}
                  >
                    Save recording privately
                  </button>
                </>
              )}
            </>
          )}
          <div className="flex flex-wrap gap-md">
            {voice.recordings.map((r) => (
              <button
                className="ui-button"
                key={r.id}
                disabled={busy || recording || micStarting}
                onClick={() => void action(() => loadMedia(r.id))}
              >
                Open recording {voice.recordings.indexOf(r) + 1} · {r.state.toLowerCase()}
              </button>
            ))}
          </div>
          {media && (
            <div className="flex flex-col gap-md">
              <p role="status">
                Recording {media.state.toLowerCase()}
                {media.duration_seconds ? ` · ${Number(media.duration_seconds).toFixed(1)}s` : ""}
              </p>
              {media.playbackUrl && (
                <audio
                  className="w-full min-w-0"
                  controls
                  src={media.playbackUrl}
                  aria-label="Saved private recording"
                />
              )}
              {["CREATED", "UPLOADED"].includes(media.state) && (
                <button
                  className="ui-button"
                  disabled={busy}
                  onClick={() =>
                    void action(async () => {
                      setMedia(
                        validateVoiceMedia(
                          await api<VoiceMedia>(`/practice/media/${media.id}/complete`, {
                            method: "POST",
                          }),
                          media.id,
                        ),
                      );
                    })
                  }
                >
                  Complete saved upload
                </button>
              )}
              {media.state === "READY" && (
                <button
                  className="ui-button"
                  disabled={busy || !consent || !capability || !!speech}
                  onClick={() => void action(transcribe)}
                >
                  Transcribe with Deepgram
                </button>
              )}
              {!capability && (
                <p>
                  Transcription is unavailable until the speech provider is configured. Saved
                  playback and text practice remain available.
                </p>
              )}
              <button
                className="ui-button"
                disabled={busy || recording || micStarting}
                onClick={() => {
                  if (
                    window.confirm(
                      "Delete this recording, its transcript and related derived voice feedback?",
                    )
                  )
                    void action(async () => {
                      await api(`/practice/media/${media.id}`, { method: "DELETE" });
                      setMedia(null);
                      setSpeech(null);
                      setDraft("");
                      setEvaluation(null);
                      setSnapshot(null);
                      setVoice(await getVoiceSession(voice.id));
                    });
                }}
              >
                Delete recording and derived feedback
              </button>
              {speech && (
                <p role="status">
                  Transcription {speech.state.toLowerCase()}
                  {speech.errorCode
                    ? ` · ${speech.errorCode}. Your saved recording is retained.`
                    : ""}
                </p>
              )}
              {speech?.state === "UNKNOWN" && (
                <p>
                  The provider outcome is unknown. This audio will not be submitted again
                  automatically; usage needs reconciliation.
                </p>
              )}
              {speech?.state === "FAILED" && (
                <button
                  className="ui-button"
                  disabled={busy || speech.attempts >= 2}
                  onClick={() =>
                    void action(async () => {
                      const body = JSON.stringify({ expectedVersion: speech.version });
                      setSpeech(
                        await api<SpeechJob>(`/ai/speech/jobs/${media.id}/retry`, {
                          method: "POST",
                          headers: {
                            "Idempotency-Key": commandKey(
                              `voice.retry:${subject}:${media.id}`,
                              body,
                            ),
                          },
                          body,
                        }),
                      );
                    })
                  }
                >
                  Retry transcription with a fresh budget
                </button>
              )}
              {speech?.result && (
                <>
                  {speech.result.providerMode === "SIMULATED" && (
                    <strong>Synthetic test transcript — no real speech recognition.</strong>
                  )}
                  <p>{speech.result.notice}</p>
                  {speech.result.uncertain && (
                    <p role="status">
                      Some words are uncertain. Listen again and correct the transcript before
                      confirming.
                    </p>
                  )}
                  <details>
                    <summary>Original transcript and word timestamps</summary>
                    <p>{speech.result.transcript}</p>
                    <ol>
                      {speech.result.words.map((word, i) => (
                        <li key={i}>
                          {word.start.toFixed(2)}–{word.end.toFixed(2)}s · {word.text} · recognition
                          confidence {Math.round(word.confidence * 100)}%
                        </li>
                      ))}
                    </ol>
                  </details>
                  <p>
                    Raw recognized word rate: {speech.result.wordsPerMinute.toFixed(1)} words/min.{" "}
                    {speech.result.timingNotice}
                  </p>
                  {!voice.turns.some((t) => t.mediaId === media.id) && voice.state === "OPEN" && (
                    <>
                      <label htmlFor="voice-transcript">Review or correct this transcript</label>
                      <textarea
                        id="voice-transcript"
                        className={`ui-control ${style}`}
                        value={draft}
                        maxLength={5000}
                        onChange={(event) => {
                          setDraft(event.target.value);
                          setEdited(true);
                          latestDirty.current = true;
                        }}
                      />
                      <p>
                        {edited
                          ? "Your correction is stored separately from the original STT transcript."
                          : "The original STT transcript is retained."}
                      </p>
                      <button
                        className="ui-button"
                        disabled={busy || !draft.trim() || draft.length > 5000}
                        onClick={() => void action(confirm)}
                      >
                        Confirm reviewed turn
                      </button>
                    </>
                  )}
                </>
              )}
            </div>
          )}
          <ol aria-label="Confirmed voice turns" className="flex flex-col gap-md">
            {voice.turns.map((turn, i) => (
              <li key={turn.mediaId}>
                <strong>
                  Turn {i + 1}
                  {turn.edited ? " · corrected transcript" : " · original transcript confirmed"}
                </strong>
                <p className="whitespace-pre-wrap">{turn.transcript}</p>
              </li>
            ))}
          </ol>
          {voice.state === "OPEN" && (
            <div className="flex flex-wrap gap-md">
              <button
                className="ui-button"
                disabled={busy || recording || micStarting || !voice.turns.length}
                onClick={() => void action(() => freeze("FOLLOW_UP"))}
              >
                Ask a grounded follow-up
              </button>
              <button
                className="ui-button"
                disabled={busy || recording || micStarting || !voice.turns.length}
                onClick={() => void action(() => freeze("FINAL"))}
              >
                Finish session and request language review
              </button>
            </div>
          )}
          {voice.snapshots.map((saved) => (
            <button
              className="ui-button"
              key={saved.id}
              disabled={busy || recording || micStarting}
              onClick={() =>
                void action(async () => {
                  setSnapshot(saved.id);
                  setEvaluation(null);
                  try {
                    setEvaluation(await voiceEvaluation(saved.id));
                  } catch (reason) {
                    if (reason instanceof ApiError && reason.status === 404)
                      setEvaluation(
                        await api<AiJob>("/ai/speaking/evaluations", {
                          method: "POST",
                          body: JSON.stringify({ voiceSnapshotId: saved.id }),
                        }),
                      );
                    else throw reason;
                  }
                })
              }
            >
              Open saved {saved.phase === "FINAL" ? "language review" : "follow-up"} · version{" "}
              {saved.version}
            </button>
          ))}
          {evaluation && (
            <p role="status">
              Language response {evaluation.state.toLowerCase()}
              {evaluation.errorCode
                ? ` · ${evaluation.errorCode}. Reviewed knowledge or provider access may be unavailable; your frozen turns are saved.`
                : ""}
            </p>
          )}
          {snapshot && evaluation?.state === "FAILED" && (
            <button
              className="ui-button"
              disabled={busy}
              onClick={() =>
                void action(async () => {
                  const body = JSON.stringify({ expectedVersion: evaluation.version });
                  setEvaluation(
                    await api<AiJob>(`/ai/speaking/evaluations/${snapshot}/retry`, {
                      method: "POST",
                      headers: {
                        "Idempotency-Key": commandKey(
                          `voice.review-retry:${subject}:${snapshot}`,
                          body,
                        ),
                      },
                      body,
                    }),
                  );
                })
              }
            >
              Retry saved language review with a fresh budget
            </button>
          )}
          {evaluation?.result && (
            <div aria-label="Saved speaking language feedback">
              <p>
                {evaluation.result.providerMode === "SIMULATED"
                  ? "Synthetic fixture feedback"
                  : "Provisional transcript-based feedback"}
              </p>
              <p>{evaluation.result.reply}</p>
              <p>{evaluation.result.summary}</p>
              <p>{evaluation.result.uncertainty}</p>
              <p>{evaluation.result.nextAction}</p>
              <ul>
                {evaluation.result.citations.map((c) => (
                  <li key={c.chunkId}>
                    {c.label}: “{c.quote}” · {c.attribution}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}
