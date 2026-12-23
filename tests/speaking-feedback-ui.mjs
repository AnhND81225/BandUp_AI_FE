import assert from "node:assert/strict";
import { fixture as common } from "./rounded-ui.mjs";
import { wave } from "./clip.mjs";
const id = (n) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const media = "/api/v1/practice/media/" + id(71);
const transcript = "I enjoy reading by the river.";
const words = transcript
  .split(" ")
  .map((text, i) => ({ text, start: i * 0.32, end: (i + 1) * 0.32, confidence: 0.91 }));
const session = {
  id: id(70),
  version: 2,
  state: "COMPLETED",
  cue: { title: "A quiet place", prompt: "Describe a place where you can focus." },
  recordings: [{ id: id(71), state: "READY" }],
  turns: [
    {
      mediaId: id(71),
      words,
      transcript,
      rawTranscript: transcript,
      durationSeconds: 2,
      edited: false,
      confidence: 0.91,
    },
  ],
  snapshots: [{ id: id(72), phase: "FINAL", version: 1 }],
};
let writes = 0,
  missing = false;
export function fixture(request, url) {
  const p = url.pathname;
  if (request.method() !== "GET" && /\/(ai|practice)\//.test(p)) writes++;
  if (p === "/api/v1/practice/speaking/voice-sessions") return { body: [session] };
  if (p.endsWith("/voice-sessions/" + session.id)) return { body: session };
  if (p.endsWith("/speech/capabilities")) return { body: { configured: true } };
  if (p === media)
    return {
      body: {
        id: id(71),
        session_id: session.id,
        state: "READY",
        bytes: wave.length,
        duration_seconds: 2,
        sha256: "a".repeat(64),
        playbackUrl: missing
          ? undefined
          : media + "/content?expires=1999999999&signature=" + "a".repeat(64),
      },
    };
  if (p.endsWith("/speech/jobs/" + id(71)))
    return {
      body: {
        id: id(71),
        state: "COMPLETED",
        version: 1,
        attempts: 1,
        result: {
          providerMode: "SIMULATED",
          durationSeconds: 2,
          wordsPerMinute: 180,
          confidence: 0.91,
          words,
          transcript,
          notice: "Confidence describes speech recognition only.",
          timingNotice: "Word rate is descriptive.",
        },
      },
    };
  if (p.endsWith("/speaking/evaluations/" + id(72)))
    return {
      body: {
        id: id(73),
        version: 1,
        state: "COMPLETED",
        result: {
          providerMode: "SIMULATED",
          reply: "Your opening sentence names the activity and the place clearly.",
          summary: "Explain why the river helps you concentrate. Add a specific sound or detail.",
          nextAction: "Record another turn using “because” to connect your idea to a reason.",
          uncertainty: "This review covers the transcript only.",
          citations: [
            {
              chunkId: id(74),
              label: "Developing a spoken answer",
              quote: "Support a point with a reason and a concrete example.",
              attribution: "Practice notes · synthetic example",
            },
          ],
        },
      },
    };
  return common(request, url);
}
export async function check(page, origin, artifacts) {
  await page.route(origin + media + "/content?*", (route) =>
    route.fulfill({ body: wave, contentType: "audio/wav" }),
  );
  await page.goto(origin + "/#speaking-studio");
  await page.locator(".speaking-recordings summary").first().click();
  await page.getByRole("button", { name: /Open recording 1/ }).click();
  const analysis = page.locator(".speech-analysis");
  await analysis.getByText("91%", { exact: true }).waitFor();
  const audio = page.getByLabel("Saved private recording");
  await page.waitForFunction(() => document.querySelector(".voice-review audio")?.readyState >= 1);
  const selected = analysis.getByRole("button", { name: "reading", exact: true });
  await selected.click();
  await page.waitForFunction(
    () => document.querySelector(".voice-review audio").currentTime >= 0.63,
  );
  await audio.evaluate((el) => el.pause());
  assert.ok(await audio.evaluate((el) => el.currentTime >= 0.63));
  await page.getByRole("button", { name: /Open saved language review/ }).click();
  const feedback = page.locator(".speech-feedback");
  await feedback.getByText("Next step").waitFor();
  await feedback.locator("summary").click();
  await feedback.getByText("Developing a spoken answer").waitFor();
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 1050 });
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.ok(await selected.evaluate((el) => el.offsetWidth < el.parentElement.clientWidth / 2));
    for (const [name, el] of [
      ["transcript", analysis],
      ["feedback", feedback],
    ]) {
      await el.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
      await el.screenshot({
        path: artifacts + "/speaking-" + name + "-" + width + ".png",
        animations: "disabled",
      });
    }
  }
  missing = true;
  await page.getByRole("button", { name: "Refresh saved voice state" }).click();
  await analysis.getByText(transcript, { exact: true }).first().waitFor();
  assert.equal(await analysis.getByRole("button").count(), 0);
  assert.equal(writes, 0);
  console.log(
    "PASS timed word playback, read-only feedback, citations, responsive layouts and missing playback fallback",
  );
}
