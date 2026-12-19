import { useEffect } from "react";
import { useSessionSubject } from "../features/auth/AuthGate";
import { api } from "../services/api";
import { appLocation } from "../services/routes";

const studyRoutes = new Set([
  "diagnostic",
  "reading-studio",
  "listening-studio",
  "writing-studio",
  "writing-task1",
  "speaking-studio",
  "learning-session",
  "assessment",
  "mistake-dna",
  "knowledge-hub",
]);

// Only a one-use server cursor crosses the network. Never send input, route or elapsed time.
export function useStudyTime(locationKey: string) {
  const subject = useSessionSubject();
  const { route, invalidResource, attemptId } = appLocation(locationKey);
  const enabled =
    !invalidResource && (studyRoutes.has(route) || (route === "exam-center" && !!attemptId));
  useEffect(() => {
    if (!enabled || !subject) return;
    let interval: number | undefined;
    let lastInput = 0;
    let previous: string | undefined;
    let pending: AbortController | undefined;
    const visible = () => document.visibilityState === "visible" && document.hasFocus();
    const send = (token?: string, signal?: AbortSignal) =>
      api<{ pulseId: string }>("/profile/study-time", {
        method: "POST",
        body: JSON.stringify({ previous: token }),
        signal,
      });
    function stop() {
      window.clearInterval(interval);
      interval = undefined;
      pending?.abort();
      pending = undefined;
      const token = previous;
      previous = undefined;
      // Best effort only. Never replay an uncertain write or block the learning task.
      if (token && performance.now() - lastInput <= 60000) void send(token).catch(() => {});
    }
    async function pulse() {
      if (!visible() || performance.now() - lastInput > 60000) return stop();
      if (pending) return;
      const controller = new AbortController();
      pending = controller;
      const token = previous;
      previous = undefined;
      try {
        const result = await send(token, controller.signal);
        if (controller.signal.aborted) return;
        if (
          typeof result?.pulseId !== "string" ||
          !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(result.pulseId)
        )
          return stop();
        previous = result.pulseId;
      } catch {
        if (!controller.signal.aborted) stop();
      } finally {
        if (pending === controller) pending = undefined;
      }
    }
    function interact(event: Event) {
      if (
        !event.isTrusted ||
        !visible() ||
        !(event.target instanceof Element) ||
        !event.target.closest(route === "exam-center" ? "main.timed-room" : "main")
      )
        return;
      if (interval !== undefined && performance.now() - lastInput > 60000) stop();
      lastInput = performance.now();
      if (interval === undefined) {
        interval = window.setInterval(pulse, 15000);
        void pulse();
      }
    }
    const inputs = ["keydown", "pointerdown", "wheel", "touchmove", "input"];
    for (const event of inputs)
      document.addEventListener(event, interact, { capture: true, passive: true });
    window.addEventListener("blur", stop);
    window.addEventListener("pagehide", stop);
    document.addEventListener("visibilitychange", stop);
    return () => {
      for (const event of inputs) document.removeEventListener(event, interact, true);
      window.removeEventListener("blur", stop);
      window.removeEventListener("pagehide", stop);
      document.removeEventListener("visibilitychange", stop);
      stop();
    };
  }, [enabled, subject, route]);
}
