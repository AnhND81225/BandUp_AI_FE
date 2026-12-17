import { useEffect, useState } from "react";
import { useSessionSubject } from "../auth/AuthGate";
import { localRecovery } from "../../services/recoveryStorage";
function key(subject: string) {
  return "bandup_review_time:" + encodeURIComponent(subject);
}
export function StudyReminder() {
  const subject = useSessionSubject();
  const [time, setTime] = useState(() => localRecovery.getItem(key(subject)) ?? "");
  const [notice, setNotice] = useState("");
  function save(value: string) {
    const ok = localRecovery.setItem(key(subject), value);
    setNotice(
      ok
        ? value
          ? "Reminder saved on this device."
          : "Reminder off."
        : "Unable to save this preference on this device.",
    );
    if (ok) setTime(value);
  }
  return (
    <section className="ui-surface p-lg flex flex-wrap items-center gap-md">
      <div className="grow">
        <h2 className="font-semibold">Daily study reminder</h2>
        <p>
          Shown in Learning Journey after your chosen device time. No email or push notifications.
        </p>
      </div>
      <input
        className="ui-control"
        type="time"
        aria-label="Daily reminder time"
        value={time}
        onChange={(e) => setTime(e.target.value)}
      />
      <button type="button" className="ui-button" disabled={!time} onClick={() => save(time)}>
        Set reminder
      </button>
      <button type="button" className="ui-button" onClick={() => save("")}>
        Turn off reminder
      </button>
      <span role="status">{notice}</span>
    </section>
  );
}
export function DailyNote({ subject }: { subject: string }) {
  const [now, setNow] = useState(() => new Date());
  const time = localRecovery.getItem(key(subject));
  const date = now.toDateString();
  const [hidden, hide] = useState(() => localRecovery.getItem(key(subject) + ":hidden"));
  useEffect(() => {
    if (!time) return;
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, [time]);
  if (!time || hidden === date || now.toTimeString().slice(0, 5) < time) return null;
  return (
    <aside className="ui-surface flex flex-wrap gap-md p-md items-center">
      <strong className="grow">Your {time} study reminder · Choose a lesson for today.</strong>
      <button
        className="ui-button"
        onClick={() => {
          localRecovery.setItem(key(subject) + ":hidden", date);
          hide(date);
        }}
      >
        Dismiss for today
      </button>
    </aside>
  );
}
