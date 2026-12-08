import { useEffect, useState } from "react";
export function ConnectionStatus() {
  const [state, setState] = useState<"online" | "offline" | "restored">(() =>
    navigator.onLine ? "online" : "offline",
  );
  useEffect(() => {
    const offline = () => setState("offline"),
      online = () => setState((current) => (current === "offline" ? "restored" : current));
    window.addEventListener("offline", offline);
    window.addEventListener("online", online);
    return () => {
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", online);
    };
  }, []);
  if (state === "online") return null;
  return (
    <aside
      role="status"
      aria-live="polite"
      className="sticky top-0 z-50 bg-warning-container text-on-warning-container border-b border-border p-md"
    >
      {state === "offline"
        ? "You are offline. Check the draft save status before leaving this page. Reconnect before checking server state."
        : "Connection restored. Refresh saved state before retrying any change whose result was unknown."}
      {state === "restored" ? (
        <button
          type="button"
          className="ui-button ml-md underline"
          onClick={() => setState("online")}
        >
          Dismiss connection notice
        </button>
      ) : null}
    </aside>
  );
}
