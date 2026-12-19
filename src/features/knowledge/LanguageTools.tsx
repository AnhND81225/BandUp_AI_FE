import { tr } from "../../i18n";
import { createContext, useContext, useEffect, useState, type FormEvent } from "react";
import { BookmarkPlus, Volume2, Sparkles } from "lucide-react";
import { api } from "../../services/api";
import "./language.css";

export const CoachDraft = createContext<((value: string) => void) | null>(null);
export function AskCoach({ question }: { question: string }) {
  const open = useContext(CoachDraft);
  return open ? (
    <button type="button" className="ui-button" onClick={() => open(question)}>
      <Sparkles size={16} aria-hidden /> {tr("Ask AI Coach")}
    </button>
  ) : null;
}

const skills = ["Reading", "Listening", "Speaking", "Writing"] as const;
export function AddWord({
  skill,
  saved,
  vietnamese: vi,
}: {
  vietnamese?: boolean;
  skill?: (typeof skills)[number];
  saved?: () => void;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const fields = Object.fromEntries(
      Array.from(new FormData(form), ([k, v]) => [k, String(v).trim()]),
    );
    setError("");
    setMessage("");
    if (
      !fields.lemma ||
      !fields.sense ||
      !fields.context.toLowerCase().includes(fields.lemma.toLowerCase())
    )
      return setError(
        vi
          ? "Nhập nghĩa và câu ví dụ có chứa từ này."
          : "Add a meaning and an example that includes the word.",
      );
    setBusy(true);
    try {
      const result = await api<{ id: string; created: boolean }>("/profile/vocabulary/notes", {
        method: "POST",
        body: JSON.stringify({ ...fields, origin: (skill ?? fields.origin).toUpperCase() }),
      });
      if (!result.id || typeof result.created !== "boolean")
        throw new Error("Check My vocabulary before retrying.");
      setMessage(
        result.created
          ? vi
            ? "Đã thêm từ. Bạn có thể ôn ngay."
            : "Added to My vocabulary. Your first review is due now."
          : vi
            ? "Bạn đã lưu từ và nghĩa này."
            : "You already saved this word and meaning.",
      );
      if (result.created) {
        form.reset();
        saved?.();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save your word.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="language-tool">
      <summary>
        <BookmarkPlus size={17} aria-hidden />
        {vi ? "Thêm từ" : "Save a word"}
        {skill
          ? vi
            ? " từ bài " +
              { Reading: "đọc", Listening: "nghe", Speaking: "nói", Writing: "viết" }[skill]
            : " from " + skill
          : ""}
      </summary>
      <form onSubmit={submit}>
        <fieldset disabled={busy}>
          <p>
            {vi
              ? "Thẻ cá nhân chỉ dùng để ôn tập."
              : "Personal cards count toward recall practice only."}
          </p>
          {!skill && (
            <label>
              {vi ? "Kỹ năng" : "From"}
              <select className="ui-control" name="origin">
                {skills.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          )}
          <label>
            {vi ? "Từ hoặc cụm từ" : tr("Word or phrase")}
            <input className="ui-control" name="lemma" maxLength={80} required />
          </label>
          <label>
            {vi ? "Nghĩa" : tr("Meaning")}
            <input className="ui-control" name="sense" maxLength={200} required />
          </label>
          <label>
            {vi ? "Câu ví dụ có chứa từ" : "Example sentence"}
            <textarea className="ui-control" name="context" maxLength={500} required />
          </label>
          <details className="col-span-full">
            <summary>{vi ? "Thông tin bổ sung" : "Optional details"}</summary>
            <div className="grid gap-md mt-md sm:grid-cols-3">
              <label>
                {vi ? "Chủ đề" : tr("Topic (optional)")}
                <input
                  name="topic"
                  className="ui-control"
                  placeholder={tr("Transport")}
                  maxLength={80}
                />
              </label>
              <label>
                {vi ? "Phiên âm IPA" : "Pronunciation (IPA, optional)"}
                <input name="ipa" className="ui-control" maxLength={100} />
              </label>
              <label>
                {vi ? "Cụm từ đi kèm" : tr("Collocation (optional)")}
                <input name="collocation" className="ui-control" maxLength={160} />
              </label>
            </div>
          </details>
          <button className="ui-button" type="submit">
            {vi ? (busy ? "Đang lưu…" : "Lưu từ") : busy ? "Saving…" : "Save personal card"}
          </button>
        </fieldset>
        {error && <p role="alert">{error}</p>}
        {message && <p role="status">{message}</p>}
      </form>
    </details>
  );
}

export function Pronounce({ word }: { word: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [word]);
  if (!("speechSynthesis" in window)) return null;
  function play() {
    const voice = speechSynthesis
      .getVoices()
      .find((v) => v.localService && /^en[-_]/i.test(v.lang));
    if (!voice) {
      setFailed(true);
      return;
    }
    const speech = new SpeechSynthesisUtterance(word);
    speech.voice = voice;
    speech.lang = voice.lang;
    speech.rate = 0.9;
    speech.onerror = () => setFailed(true);
    setFailed(false);
    speechSynthesis.speak(speech);
  }
  return (
    <>
      <button className="ui-button" type="button" onClick={play}>
        <Volume2 size={16} aria-hidden /> {tr("Hear word")}
      </button>
      {failed && <small role="status">{tr("English audio is unavailable on this device.")}</small>}
    </>
  );
}

type Stats = { total: number; due: number; retained: number; reviews: number; recalled: number };
export function RecallStats() {
  const [value, setValue] = useState<Stats>(),
    [error, setError] = useState("");
  async function load() {
    setError("");
    setValue(undefined);
    try {
      const data = await api<Stats>("/profile/vocabulary/stats");
      if (
        ![data.total, data.due, data.retained, data.reviews, data.recalled].every(
          (n) => Number.isSafeInteger(n) && n >= 0,
        ) ||
        data.recalled > data.reviews
      )
        throw new Error("Could not verify your review totals.");
      setValue(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load recall history.");
    }
  }
  return (
    <details
      className="language-tool"
      onToggle={(e) => {
        if (e.currentTarget.open) void load();
      }}
    >
      <summary>{tr("Vocabulary recall")}</summary>
      {error ? (
        <p role="alert">
          {error}{" "}
          <button className="ui-button" onClick={load}>
            {tr("Retry")}
          </button>
        </p>
      ) : value ? (
        <>
          <div className="recall-grid">
            {[
              [value.total, "Saved words"],
              [value.due, "Due now"],
              [value.retained, "Recalled 3 times in a row"],
              [
                value.reviews ? Math.round((value.recalled / value.reviews) * 100) + "%" : "—",
                "Self-rated recall",
              ],
            ].map(([n, label]) => (
              <div key={label}>
                <strong>{n}</strong>
                {label}
              </div>
            ))}
          </div>
          <p>
            {tr("Good or Easy on")} {value.recalled} of {value.reviews}{" "}
            {tr("reviews. Self-ratings do not affect your IELTS band.")}
          </p>
          <a
            className="ui-button"
            href={value.due ? "#knowledge-hub?study=due" : "#knowledge-hub?study=words"}
          >
            {value.due ? "Review due cards" : "Open vocabulary"}
          </a>
        </>
      ) : (
        <p>{tr("Loading review history…")}</p>
      )}
    </details>
  );
}
