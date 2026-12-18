import { createContext, useContext, useEffect, useState, type FormEvent } from "react";
import { BookmarkPlus, Volume2, Sparkles } from "lucide-react";
import { api } from "../../services/api";
import "./language.css";

export const CoachDraft = createContext<((value: string) => void) | null>(null);
export function AskCoach({ question }: { question: string }) {
  const open = useContext(CoachDraft);
  return open ? (
    <button type="button" className="ui-button" onClick={() => open(question)}>
      <Sparkles size={16} aria-hidden /> Ask AI Coach
    </button>
  ) : null;
}

const skills = ["Reading", "Listening", "Speaking", "Writing"] as const;
export function AddWord({ skill, saved }: { skill?: (typeof skills)[number]; saved?: () => void }) {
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
      return setError("Add a meaning and an example that includes the word.");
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
          ? "Added to My vocabulary. Your first review is due now."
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
        Save a word{skill ? " from " + skill : ""}
      </summary>
      <form onSubmit={submit}>
        <fieldset disabled={busy}>
          <p>
            Use your own definition and example. Personal cards count toward recall practice only.
          </p>
          {!skill && (
            <label>
              From
              <select className="ui-control" name="origin">
                {skills.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          )}
          <label>
            Word or phrase
            <input className="ui-control" name="lemma" maxLength={80} required />
          </label>
          <label>
            Meaning
            <input className="ui-control" name="sense" maxLength={200} required />
          </label>
          <label>
            Example sentence
            <textarea className="ui-control" name="context" maxLength={500} required />
          </label>
          <label>
            Topic (optional)
            <input name="topic" className="ui-control" placeholder="Transport" maxLength={80} />
          </label>
          <label>
            Pronunciation (IPA, optional)
            <input name="ipa" className="ui-control" maxLength={100} />
          </label>
          <label>
            Collocation (optional)
            <input name="collocation" className="ui-control" maxLength={160} />
          </label>
          <button className="ui-button" type="submit">
            {busy ? "Saving…" : "Save personal card"}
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
        <Volume2 size={16} aria-hidden /> Hear word
      </button>
      {failed && <small role="status">English audio is unavailable on this device.</small>}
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
      <summary>Vocabulary recall</summary>
      {error ? (
        <p role="alert">
          {error}{" "}
          <button className="ui-button" onClick={load}>
            Retry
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
            Good or Easy on {value.recalled} of {value.reviews} reviews. Self-ratings do not affect
            your IELTS band.
          </p>
          <a
            className="ui-button"
            href={value.due ? "#knowledge-hub?study=due" : "#knowledge-hub?study=words"}
          >
            {value.due ? "Review due cards" : "Open vocabulary"}
          </a>
        </>
      ) : (
        <p>Loading review history…</p>
      )}
    </details>
  );
}
