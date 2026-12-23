import assert from "node:assert/strict";
import test from "node:test";
import {
  mediaPath,
  getVoiceMedia,
  speechJob,
  listVoiceSessions,
  voiceEvaluation,
} from "./speaking";
import { encodeWave } from "../features/speaking/recording";
import { api } from "./api";
const id = "00000000-0000-0000-0000-000000000001";
const link = `/api/v1/practice/media/${id}/content?expires=1999999999&signature=${"a".repeat(64)}`;
test("canonical PCM WAV retains exact duration, downmixes stereo and bounds actual samples", async () => {
  const audio = encodeWave(
    [new Float32Array(48000).fill(0.5), new Float32Array(48000).fill(-0.5)],
    48000,
  );
  const buffer = await audio.arrayBuffer(),
    view = new DataView(buffer);
  assert.equal(audio.type, "audio/wav");
  assert.equal(buffer.byteLength, 32044);
  assert.equal(view.getUint32(24, true), 16000);
  assert.equal(view.getUint16(22, true), 1);
  assert.equal(view.getInt16(44, true), 0);
  assert.equal(view.getUint32(40, true) / 32000, 1);
  assert.throws(() => encodeWave([new Float32Array(7999)], 8000));
  assert.throws(() => encodeWave([new Float32Array(16000 * 181)], 16000));
  assert.throws(() => encodeWave([new Float32Array(16000).fill(NaN)], 16000));
});
test("private links stay on the authenticated media route and bind the recording", () => {
  assert.equal(mediaPath(link, id), link.slice(7));
  for (const url of [
    "https://evil.example" + link,
    "//evil.example" + link,
    link + "#fragment",
    link + "&x=1",
    link.replace("signature=", "signature=BAD"),
  ])
    assert.throws(() => mediaPath(url, id));
  assert.throws(() => mediaPath(link, "00000000-0000-0000-0000-000000000002"));
});
test("malformed media URLs and transcript timings fail safely before playback/render", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      id,
      state: "READY",
      bytes: 64044,
      sha256: "a".repeat(64),
      duration_seconds: 2,
      playbackUrl: "https://evil.example/audio",
    }),
  );
  await assert.rejects(getVoiceMedia(id));
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      id,
      state: "COMPLETED",
      version: 2,
      attempts: 1,
      result: {
        transcript: "hello",
        durationSeconds: 2,
        confidence: 0.8,
        wordsPerMinute: 30,
        words: [{ text: "hello", start: 3, end: 4, confidence: 0.8 }],
      },
    }),
  );
  await assert.rejects(speechJob(id));
});
test("binary upload preserves audio type and CSRF without automatic replay", async (t) => {
  let uploads = 0;
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    if (url.endsWith("/auth/csrf"))
      return Response.json({ headerName: "X-CSRF-TOKEN", token: "test-only" });
    uploads++;
    assert.equal(new Headers(init.headers).get("Content-Type"), "audio/wav");
    assert.equal(new Headers(init.headers).get("X-CSRF-TOKEN"), "test-only");
    assert.ok(init.body instanceof Blob);
    return Response.json({ code: "UNAVAILABLE" }, { status: 503 });
  });
  await assert.rejects(
    api(mediaPath(link), {
      method: "PUT",
      headers: { "Content-Type": "audio/wav" },
      body: encodeWave([new Float32Array(16000)], 16000),
    }),
  );
  assert.equal(uploads, 1);
});

test("malformed saved-session and language-review collections fail before rendering", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json({}));
  await assert.rejects(listVoiceSessions());
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      id,
      state: "COMPLETED",
      result: { reply: "unverified", summary: "unverified", citations: null },
    }),
  );
  await assert.rejects(voiceEvaluation(id));
});

test("Speech review rejects negative rates, unknown providers and invalid source labels", async (t) => {
  const result = {
    transcript: "hello",
    durationSeconds: 2,
    confidence: 0.9,
    wordsPerMinute: 30,
    providerMode: "DEEPGRAM",
    words: [{ text: "hello", start: 0, end: 0.4, confidence: 0.9 }],
  };
  let response: unknown = result;
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ id, state: "COMPLETED", version: 1, attempts: 1, result: response }),
  );
  assert.equal((await speechJob(id))?.result?.words[0].text, "hello");
  for (const invalid of [{ providerMode: "OTHER" }, { wordsPerMinute: -1 }, { timingNotice: [] }]) {
    response = { ...result, ...invalid };
    await assert.rejects(speechJob(id));
  }
  response = {
    reply: "Good",
    summary: "Try again",
    citations: [{ chunkId: id, quote: "Example", label: {} }],
  };
  await assert.rejects(voiceEvaluation(id));
});
