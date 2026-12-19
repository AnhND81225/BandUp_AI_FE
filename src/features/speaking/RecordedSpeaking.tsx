import { tr } from "../../i18n";
import { AddWord } from "../knowledge/LanguageTools";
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
  saveVoiceMedia,
  speechJob,
  voiceEvaluation,
  type SpeechJob,
  type VoiceMedia,
  type VoiceSession,
} from "../../services/speaking";
import {
  Mic,
  RefreshCw,
  Wrench,
  Bus,
  Sprout,
  Library,
  GraduationCap,
  House,
  BriefcaseBusiness,
  PenLine,
  Check,
  AudioLines,
} from "lucide-react";
import "./speaking.css";
import { MAX_RECORDING_SECONDS, startRecording, type Recording } from "./recording";

import { useAppStore } from "../../store/useAppStore";
const focusNames: Record<string, string> = {
  "grammar.agreement": "Hòa hợp chủ vị",
  "grammar.tense": "Thì động từ",
  "grammar.articles": "Mạo từ",
  "writing.cohesion": "Liên kết ý",
};
const topics = [
  {
    name: "Repair cafe",
    label: "Quán sửa đồ",
    Icon: Wrench,
    cue: "You volunteer at a repair cafe. Explain a repair to a visitor and suggest how to prevent another breakdown.",
  },
  {
    name: "Night bus",
    label: "Xe buýt đêm",
    Icon: Bus,
    cue: "You work at a hospital. Ask a transport planner for a new night bus stop and explain who would use it.",
  },
  {
    name: "Rooftop garden",
    label: "Vườn sân thượng",
    Icon: Sprout,
    cue: "You want to start a garden on a shared roof. Persuade a neighbour to help and agree on a watering schedule.",
  },
  {
    name: "Library of things",
    label: "Mượn dụng cụ",
    Icon: Library,
    cue: "You are joining a tool library. Ask how to borrow a drill and what to do if it breaks.",
  },
  {
    name: "Seminar",
    label: "Hội thảo",
    Icon: GraduationCap,
    cue: "Seminar roleplay. You are a student proposing a change to assessment. Explain it to a lecturer and answer their concerns.",
  },
  {
    name: "Housing",
    label: "Nhà ở",
    Icon: House,
    cue: "Housing roleplay. You are a tenant reporting a repair. Describe the problem to a housing officer and agree on a time.",
  },
  {
    name: "Workplace",
    label: "Công việc",
    Icon: BriefcaseBusiness,
    cue: "Workplace roleplay. You are a team member asking a manager for a deadline change. Explain the trade-offs and suggest a solution.",
  },
];
export function RecordedSpeaking() {
  const { selectedAIStudio, vietnamese: vi } = useAppStore();
  const roleplay = selectedAIStudio === "AI Roleplay";
  const subject = useSessionSubject();
  const [sessions, setSessions] = useState<
    { id: string; cue: VoiceSession["cue"]; state: string }[]
  >([]);
  const [voice, setVoice] = useState<VoiceSession | null>(null);
  const [skills, setSkills] = useState<{ id: string; label: string }[]>([]);
  const [skill, setSkill] = useState("grammar.agreement"),
    [topic, setTopic] = useState("");
  const [consent, setConsent] = useState(false),
    [busy, setBusy] = useState(true),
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
        if (!roleplay && rows[0]) setVoice(await getVoiceSession(rows[0].id, signal));
      }),
      api<{ id: string; label: string }[]>("/content/skills", { signal }).then((rows) => {
        const eligible = rows.filter(
          (s) => s.id.startsWith("grammar.") || s.id === "writing.cohesion",
        );
        setSkills(eligible);
        if (eligible.length && !eligible.some((s) => s.id === "grammar.agreement"))
          setSkill(eligible[0].id);
      }),
      api<{ configured: boolean }>("/ai/speech/capabilities", { signal }).then((value) =>
        setCapability(value.configured),
      ),
    ]).then((results) => {
      if (!signal.aborted) {
        const failure = results.find((r) => r.status === "rejected");
        setBusy(false);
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
    const value = await getVoiceMedia(id);
    const job = await speechJob(id);
    setMedia(value);
    setSpeech(job);
    if (id === media?.id && latestDirty.current && job?.result) return;
    latestDirty.current = false;
    setEdited(false);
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
    const next = await getVoiceSession(result.id);
    setSessions(await listVoiceSessions());
    selectSession(next);
  }
  function selectSession(next: VoiceSession | null) {
    setVoice(next);
    setConsent(false);
    setEdited(false);
    latestDirty.current = false;
    upload.current = null;
    confirmIntent.current = null;
    startIntent.current = null;
    setMedia(null);
    setSpeech(null);
    setBlob(null);
    setDraft("");
    setEvaluation(null);
    setSnapshot(null);
  }
  function canLeaveDraft() {
    return !latestDirty.current || window.confirm("Discard your unconfirmed transcript edits?");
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
    setElapsed(0);
    upload.current = null;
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
    const value = await saveVoiceMedia(voice.id, upload.current);
    setMedia(value);
    setBlob(null);
    setElapsed(0);
    upload.current = null;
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
    latestDirty.current = false;
    setEdited(false);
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
  const capturing = recording || micStarting;
  const locked = busy || capturing || !!blob;
  const seconds = Math.min(Math.floor(elapsed), MAX_RECORDING_SECONDS);
  return (
    <section
      className="voice-workspace ui-surface bg-surface border border-border rounded-lg p-xl flex flex-col gap-md min-w-0"
      aria-label={tr("Recorded speaking practice")}
    >
      <div className="voice-toolbar">
        <label htmlFor="voice-session">{tr("Saved voice session")}</label>
        <select
          id="voice-session"
          className={`ui-control ${style}`}
          value={voice?.id ?? ""}
          disabled={locked}
          onChange={(event) =>
            void action(async () => {
              const id = event.target.value;
              if (canLeaveDraft()) selectSession(id ? await getVoiceSession(id) : null);
            })
          }
        >
          <option value="">{tr("New personal topic")}</option>
          {sessions.map((s) => (
            <option key={s.id} value={s.id}>
              {s.cue.title} ·{" "}
              {s.state === "OPEN"
                ? vi
                  ? "Đang luyện"
                  : "In progress"
                : vi
                  ? "Đã kết thúc"
                  : "Closed"}
            </option>
          ))}
        </select>
        <button
          className="ui-button"
          aria-label={tr("Refresh saved voice state")}
          onClick={() => void action(refresh)}
          disabled={locked}
        >
          <RefreshCw size={16} aria-hidden="true" /> {tr("Refresh")}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {!voice ? (
        <>
          <div className="voice-setup">
            <div>
              <h2>{vi ? "Chọn tình huống" : "Choose a scenario"}</h2>
              <p className="voice-hint">
                {vi
                  ? "Chọn một vai hoặc viết chủ đề riêng."
                  : "Pick a role or write your own topic."}
              </p>
              <div className="voice-topics">
                {topics.map(({ name, cue, label, Icon }) => {
                  return (
                    <button
                      key={name}
                      type="button"
                      disabled={busy}
                      aria-pressed={topic === cue}
                      onClick={() => setTopic(cue)}
                    >
                      <Icon aria-hidden size={21} />
                      {vi ? label : name}
                      {topic === cue && <Check aria-hidden size={16} />}
                    </button>
                  );
                })}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    document.querySelector<HTMLTextAreaElement>("#voice-topic")?.select()
                  }
                >
                  <PenLine aria-hidden size={21} />
                  {vi ? "Tự viết" : "Write my own"}
                </button>
              </div>
            </div>
            <div className="voice-compose">
              <label htmlFor="voice-topic">{tr("Your discussion topic")}</label>
              <textarea
                id="voice-topic"
                className={`ui-control ${style}`}
                value={topic}
                maxLength={500}
                onChange={(event) => setTopic(event.target.value)}
                placeholder="Describe a place you enjoy visiting, and explain why."
              />
              <div className="voice-actions">
                <div>
                  <label htmlFor="voice-skill">{tr("Language focus")}</label>
                  <select
                    id="voice-skill"
                    className={`ui-control ${style}`}
                    value={skill}
                    onChange={(event) => setSkill(event.target.value)}
                  >
                    {skills.map((s) => (
                      <option key={s.id} value={s.id}>
                        {vi ? (focusNames[s.id] ?? s.label) : s.label}
                      </option>
                    ))}
                  </select>
                </div>
                <ActionPillButton
                  onClick={() => void action(create)}
                  disabled={busy || !topic.trim() || !skills.some((s) => s.id === skill)}
                >
                  {tr("Start voice session")}
                </ActionPillButton>
              </div>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="voice-grid">
            <div className="voice-cue">
              <span role="status" className="voice-label">
                <AudioLines aria-hidden size={18} />
                {voice.state === "OPEN"
                  ? vi
                    ? "Chủ đề luyện nói"
                    : "Discussion topic"
                  : vi
                    ? "Đã hoàn thành"
                    : "Session completed"}
              </span>
              <h2>{voice.cue.title}</h2>
              {voice.cue.prompt !== voice.cue.title && <p>{voice.cue.prompt}</p>}
              <details>
                <summary>{vi ? "Thông tin bài luyện" : "About this practice"}</summary>
                <small>{voice.cue.notice}</small>
              </details>
              <strong>
                {voice.turns.length}{" "}
                {vi
                  ? "lượt đã xác nhận"
                  : voice.turns.length === 1
                    ? "confirmed turn"
                    : "confirmed turns"}
              </strong>
            </div>
            {voice.state === "OPEN" && (
              <div className="voice-recorder" data-live={capturing}>
                <div className="voice-clock">
                  <div className="voice-dial">
                    <svg viewBox="0 0 80 80" aria-hidden>
                      <circle
                        cx="40"
                        cy="40"
                        r="36"
                        pathLength={MAX_RECORDING_SECONDS}
                        strokeDasharray={`${seconds} ${MAX_RECORDING_SECONDS}`}
                      />
                    </svg>
                    <Mic aria-hidden size={26} />
                  </div>
                  <strong>
                    {String(Math.floor(seconds / 60)).padStart(2, "0")}:
                    {String(seconds % 60).padStart(2, "0")}
                  </strong>
                  <span>/ {MAX_RECORDING_SECONDS / 60}:00</span>
                </div>
                <label className="voice-consent">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(event) => setConsent(event.target.checked)}
                    disabled={recording || micStarting || busy}
                  />
                  {tr(
                    "I consent to private audio storage and processing by Deepgram and transcript processing by OpenAI when requested. I can delete recordings. Provider retention is separate from local deletion.",
                  )}
                </label>
                <div className="flex flex-wrap gap-md">
                  {!capturing && !blob && (
                    <ActionPillButton
                      onClick={() => void record()}
                      disabled={!consent || busy || edited}
                    >
                      {tr("Record a turn")}
                    </ActionPillButton>
                  )}
                  {recording && (
                    <ActionPillButton
                      tone="danger"
                      onClick={() => recorder.current?.stop()}
                      disabled={!recording}
                    >
                      {tr("Stop recording")}
                    </ActionPillButton>
                  )}
                  {(capturing || blob) && (
                    <button className="ui-button" onClick={discard} disabled={busy}>
                      Discard recording
                    </button>
                  )}
                </div>
                {micStarting && <p role="status">{tr("Waiting for microphone permission…")}</p>}
                {recording && (
                  <div className="recording-status" role="status">
                    {tr("Recording ·")} {Math.floor(elapsed)}s{" "}
                    <meter
                      min={0}
                      max={1}
                      value={level}
                      aria-label={tr("Microphone input level")}
                    />
                  </div>
                )}
                {preview && (
                  <>
                    <audio
                      className="w-full min-w-0"
                      controls
                      src={preview}
                      aria-label={tr("Unsaved recording preview")}
                    />
                    <ActionPillButton onClick={() => void action(save)} disabled={busy || !consent}>
                      {tr("Save recording privately")}
                    </ActionPillButton>
                  </>
                )}
              </div>
            )}
          </div>
          {voice.recordings.length > 0 && (
            <>
              <h2>{tr("Recordings")}</h2>
              <div className="flex flex-wrap gap-md">
                {voice.recordings.map((r) => (
                  <button
                    className="ui-button"
                    key={r.id}
                    disabled={locked}
                    aria-pressed={media?.id === r.id}
                    onClick={() => {
                      if (r.id === media?.id || canLeaveDraft()) void action(() => loadMedia(r.id));
                    }}
                  >
                    {tr("Open recording")} {voice.recordings.indexOf(r) + 1} ·{" "}
                    {r.state.toLowerCase()}
                  </button>
                ))}
              </div>
            </>
          )}
          {media && (
            <div className="voice-review">
              <p role="status">
                {tr("Recording")} {media.state.toLowerCase()}
                {media.duration_seconds ? ` · ${Number(media.duration_seconds).toFixed(1)}s` : ""}
              </p>
              {media.playbackUrl && (
                <audio
                  className="w-full min-w-0"
                  controls
                  src={media.playbackUrl}
                  aria-label={tr("Saved private recording")}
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
                  {tr("Complete saved upload")}
                </button>
              )}
              {media.state === "READY" && (
                <button
                  className="ui-button"
                  disabled={locked || !consent || !capability || !!speech}
                  onClick={() => void action(transcribe)}
                >
                  {tr("Transcribe with Deepgram")}
                </button>
              )}
              {!capability && (
                <p>
                  {tr(
                    "Transcription is unavailable until the speech provider is configured. Saved playback and text practice remain available.",
                  )}
                </p>
              )}
              <button
                className="ui-button voice-delete"
                disabled={locked}
                onClick={() => {
                  if (
                    window.confirm(
                      "Delete this recording, its transcript and related derived voice feedback?",
                    )
                  )
                    void action(async () => {
                      await api(`/practice/media/${media.id}`, { method: "DELETE" });
                      setMedia(null);
                      setEdited(false);
                      latestDirty.current = false;
                      setSpeech(null);
                      setDraft("");
                      setEvaluation(null);
                      setSnapshot(null);
                      setVoice(await getVoiceSession(voice.id));
                    });
                }}
              >
                {tr("Delete recording and derived feedback")}
              </button>
              {speech && (
                <p role="status">
                  {tr("Transcription")} {speech.state.toLowerCase()}
                  {speech.errorCode
                    ? ` · ${speech.errorCode}. Your saved recording is retained.`
                    : ""}
                </p>
              )}
              {speech?.state === "UNKNOWN" && (
                <p>
                  {tr(
                    "The provider outcome is unknown. This audio will not be submitted again automatically; usage needs reconciliation.",
                  )}
                </p>
              )}
              {speech?.state === "FAILED" && (
                <button
                  className="ui-button"
                  disabled={locked || !consent || !capability || speech.attempts >= 2}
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
                  {tr("Retry transcription with a fresh budget")}
                </button>
              )}
              {speech?.result && (
                <>
                  {speech.result.providerMode === "SIMULATED" && (
                    <strong>{tr("Synthetic test transcript — no real speech recognition.")}</strong>
                  )}
                  <p>{speech.result.notice}</p>
                  {speech.result.uncertain && (
                    <p role="status">
                      {tr(
                        "Some words are uncertain. Listen again and correct the transcript before confirming.",
                      )}
                    </p>
                  )}
                  <details>
                    <summary>{tr("Original transcript and word timestamps")}</summary>
                    <p>{speech.result.transcript}</p>
                    <ol>
                      {speech.result.words.map((word, i) => (
                        <li key={i}>
                          {word.start.toFixed(2)}–{word.end.toFixed(2)}s · {word.text}{" "}
                          {tr("· recognition confidence")} {Math.round(word.confidence * 100)}%
                        </li>
                      ))}
                    </ol>
                  </details>
                  <p>
                    {tr("Raw recognized word rate:")} {speech.result.wordsPerMinute.toFixed(1)}{" "}
                    {tr("words/min.")} {speech.result.timingNotice}
                  </p>
                  {!voice.turns.some((t) => t.mediaId === media.id) && voice.state === "OPEN" && (
                    <>
                      <label htmlFor="voice-transcript">
                        {tr("Review or correct this transcript")}
                      </label>
                      <textarea
                        id="voice-transcript"
                        className={`ui-control ${style}`}
                        disabled={busy || capturing || !!blob}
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
                        disabled={locked || !draft.trim() || draft.length > 5000}
                        onClick={() => void action(confirm)}
                      >
                        {tr("Confirm reviewed turn")}
                      </button>
                    </>
                  )}
                </>
              )}
            </div>
          )}
          {voice.turns.length > 0 && <h2>{tr("Confirmed turns")}</h2>}
          <ol aria-label={tr("Confirmed voice turns")} className="flex flex-col gap-md">
            {voice.turns.map((turn, i) => (
              <li key={turn.mediaId}>
                <strong>
                  {tr("Turn")} {i + 1}
                  {turn.edited ? " · corrected transcript" : " · original transcript confirmed"}
                </strong>
                <p className="whitespace-pre-wrap">{turn.transcript}</p>
              </li>
            ))}
          </ol>
          {voice.state === "OPEN" && voice.turns.length > 0 && (
            <div className="flex flex-wrap gap-md">
              <button
                className="ui-button"
                disabled={locked || edited || !voice.turns.length}
                onClick={() => void action(() => freeze("FOLLOW_UP"))}
              >
                {tr("Ask a grounded follow-up")}
              </button>
              <button
                className="ui-button"
                disabled={locked || edited || !voice.turns.length}
                onClick={() => void action(() => freeze("FINAL"))}
              >
                {tr("Finish session and request language review")}
              </button>
            </div>
          )}
          {voice.snapshots.map((saved) => (
            <button
              className="ui-button"
              key={saved.id}
              disabled={locked}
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
              {tr("Open saved")} {saved.phase === "FINAL" ? "language review" : "follow-up"}{" "}
              {tr("· version")} {saved.version}
            </button>
          ))}
          {evaluation && (
            <p role="status">
              {tr("Language response")} {evaluation.state.toLowerCase()}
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
              {tr("Retry saved language review with a fresh budget")}
            </button>
          )}
          {evaluation?.result && (
            <div className="voice-review" aria-label={tr("Saved speaking language feedback")}>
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
      <AddWord skill="Speaking" vietnamese={vi} />
    </section>
  );
}
