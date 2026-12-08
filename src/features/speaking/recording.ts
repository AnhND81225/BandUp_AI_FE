const RATE = 16000;
export const MAX_RECORDING_SECONDS = 180;
export const MAX_RECORDING_BYTES = 15 * 1024 * 1024;

/** One canonical wire format lets the server validate duration without executing arbitrary codecs. */
export function encodeWave(channels: Float32Array[], sourceRate: number): Blob {
  if (!channels.length || !Number.isFinite(sourceRate) || sourceRate < 8000 || sourceRate > 192000)
    throw new Error("This recording format is unsupported.");
  const frames = channels[0].length;
  const duration = frames / sourceRate;
  if (!Number.isFinite(duration) || duration < 1 || duration > MAX_RECORDING_SECONDS)
    throw new Error("Record between 1 and 180 seconds.");
  if (channels.length > 2 || channels.some((c) => c.length !== frames))
    throw new Error("Record mono or stereo audio.");
  const samples = Math.floor(duration * RATE);
  const buffer = new ArrayBuffer(44 + samples * 2);
  const view = new DataView(buffer);
  const tag = (at: number, text: string) =>
    [...text].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  tag(0, "RIFF");
  view.setUint32(4, buffer.byteLength - 8, true);
  tag(8, "WAVE");
  tag(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, RATE, true);
  view.setUint32(28, RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  tag(36, "data");
  view.setUint32(40, samples * 2, true);
  for (let i = 0; i < samples; i++) {
    const position = (i * sourceRate) / RATE;
    const left = Math.floor(position),
      right = Math.min(left + 1, frames - 1),
      fraction = position - left;
    let sample = 0;
    for (const channel of channels)
      sample += (channel[left] * (1 - fraction) + channel[right] * fraction) / channels.length;
    if (!Number.isFinite(sample)) throw new Error("The recording contains invalid audio samples.");
    sample = Math.max(-1, Math.min(1, sample));
    view.setInt16(44 + i * 2, Math.round(sample * (sample < 0 ? 32768 : 32767)), true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}

export interface Recording {
  finished: Promise<Blob>;
  startedAt: number;
  stop(): void;
  cancel(): void;
  level(): number;
}
export async function startRecording(signal: AbortSignal): Promise<Recording> {
  signal.throwIfAborted();
  if (
    !window.isSecureContext ||
    !navigator.mediaDevices?.getUserMedia ||
    typeof MediaRecorder === "undefined"
  )
    throw new Error(
      "Recording needs a supported browser on HTTPS or localhost. Text practice is still available.",
    );
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true },
    video: false,
  });
  if (signal.aborted) {
    stream.getTracks().forEach((t) => t.stop());
    signal.throwIfAborted();
  }
  let context: AudioContext | undefined;
  const earlyAbort = () => {
    stream.getTracks().forEach((track) => track.stop());
    if (context && context.state !== "closed") void context.close().catch(() => undefined);
  };
  signal.addEventListener("abort", earlyAbort, { once: true });
  let recorder: MediaRecorder;
  try {
    context = new AudioContext({ sampleRate: RATE });
    await context.resume();
    signal.throwIfAborted();
    const mime = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"].find((m) =>
      MediaRecorder.isTypeSupported(m),
    );
    recorder = new MediaRecorder(stream, {
      ...(mime ? { mimeType: mime } : {}),
      audioBitsPerSecond: 96000,
    });
  } catch (error) {
    stream.getTracks().forEach((t) => t.stop());
    signal.removeEventListener("abort", earlyAbort);
    if (context && context.state !== "closed") await context.close();
    throw error;
  }
  const source = context.createMediaStreamSource(stream),
    analyser = context.createAnalyser();
  analyser.fftSize = 256;
  source.connect(analyser);
  const values = new Uint8Array(analyser.fftSize);
  let cancelled = false,
    total = 0,
    timer: ReturnType<typeof setTimeout>;
  const chunks: Blob[] = [];
  const stop = () => {
    if (recorder.state !== "inactive") recorder.stop();
  };
  const cancel = () => {
    cancelled = true;
    stop();
    stream.getTracks().forEach((t) => t.stop());
  };
  const cleanup = () => {
    clearTimeout(timer);
    signal.removeEventListener("abort", cancel);
    signal.removeEventListener("abort", earlyAbort);
    stream.getTracks().forEach((t) => t.stop());
    source.disconnect();
  };
  const finished = new Promise<Blob>((resolve, reject) => {
    recorder.ondataavailable = (event) => {
      total += event.data.size;
      if (total > MAX_RECORDING_BYTES) {
        cancelled = true;
        stop();
      } else if (event.data.size) chunks.push(event.data);
    };
    recorder.onerror = () => {
      cancelled = true;
      stop();
      cleanup();
      if (context.state !== "closed") void context.close();
      reject(new Error("Recording failed. Your previously saved turns remain available."));
    };
    recorder.onstop = async () => {
      cleanup();
      try {
        if (cancelled || signal.aborted)
          throw new DOMException("Recording cancelled. No audio was submitted.", "AbortError");
        const raw = new Blob(chunks, { type: recorder.mimeType });
        const decoded = await context.decodeAudioData(await raw.arrayBuffer());
        signal.throwIfAborted();
        resolve(
          encodeWave(
            Array.from({ length: decoded.numberOfChannels }, (_, i) => decoded.getChannelData(i)),
            decoded.sampleRate,
          ),
        );
      } catch (error) {
        reject(error);
      } finally {
        if (context.state !== "closed") await context.close();
      }
    };
  });
  signal.addEventListener("abort", cancel, { once: true });
  try {
    recorder.start(250);
  } catch (error) {
    cleanup();
    await context.close();
    throw error;
  }
  timer = setTimeout(stop, 179000);
  return {
    finished,
    startedAt: performance.now(),
    stop,
    cancel,
    level() {
      analyser.getByteTimeDomainData(values);
      return Math.min(
        1,
        Math.sqrt(values.reduce((sum, v) => sum + ((v - 128) / 128) ** 2, 0) / values.length) * 3,
      );
    },
  };
}
