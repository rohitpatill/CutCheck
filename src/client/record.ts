import { ApiError } from "./api";

/** Sarvam reads clips of up to 30 seconds. */
const LONGEST_MS = 28_000;

/** A pause this long after speech means the question is over. */
const PAUSE_MS = 1_400;
/** With no speech at all, stop anyway so the microphone is not left open. */
const NO_SPEECH_MS = 7_000;
const TICK_MS = 100;
/** Speech into a phone or laptop microphone is well above this; a quiet room is well below. */
const QUIETEST_VOICE = 0.02;
const FULL_LEVEL = 0.15;

export interface Recording {
  /** Settles when the pause after speech, the user or the time limit ends the recording. */
  audio: Promise<Blob>;
  finish: () => void;
}

/**
 * Follows how loud the microphone is and calls `onPause` when the person has
 * stopped talking. Where the browser gives no level, nothing is called and the
 * person ends the recording with the button.
 */
function followVoice(
  stream: MediaStream,
  onLevel: (level: number) => void,
  onPause: () => void,
): () => void {
  const Context =
    window.AudioContext ??
    (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Context) return () => {};

  const context = new Context();
  const analyser = context.createAnalyser();
  analyser.fftSize = 1024;
  context.createMediaStreamSource(stream).connect(analyser);
  void context.resume().catch(() => {});

  const samples = new Float32Array(analyser.fftSize);
  let floor = Number.POSITIVE_INFINITY;
  let loudTicks = 0;
  let hasSpoken = false;
  let quietMs = 0;
  let totalMs = 0;

  const timer = setInterval(() => {
    // A suspended context reports silence, which would cut a real question short.
    if (context.state !== "running") return;
    analyser.getFloatTimeDomainData(samples);
    const level = Math.sqrt(samples.reduce((sum, x) => sum + x * x, 0) / samples.length);
    // The room's own noise: the quietest level so far, allowed to drift up slowly.
    floor = Math.min(level, floor * 1.02 + 0.0001);
    const isVoice = level > Math.max(QUIETEST_VOICE, floor * 3);
    onLevel(Math.min(1, level / FULL_LEVEL));

    totalMs += TICK_MS;
    loudTicks = isVoice ? loudTicks + 1 : 0;
    quietMs = isVoice ? 0 : quietMs + TICK_MS;
    // Two ticks in a row, so that a click or a cough does not count as speech.
    if (loudTicks >= 2) hasSpoken = true;
    if (hasSpoken ? quietMs >= PAUSE_MS : totalMs >= NO_SPEECH_MS) onPause();
  }, TICK_MS);

  return () => {
    clearInterval(timer);
    void context.close().catch(() => {});
  };
}

/**
 * Opens the microphone and records one question. It ends by itself when the
 * person stops talking. Aborting closes it and throws the recording away.
 */
export async function startRecording(
  signal: AbortSignal,
  onLevel: (level: number) => void,
): Promise<Recording> {
  const stream = await openMicrophone();
  const closeStream = () => stream.getTracks().forEach((track) => track.stop());
  if (signal.aborted) {
    closeStream();
    throw signal.reason as Error;
  }

  const recorder = new MediaRecorder(stream);
  const parts: Blob[] = [];
  const finish = () => {
    if (recorder.state !== "inactive") recorder.stop();
  };
  const timer = setTimeout(finish, LONGEST_MS);
  const stopFollowing = followVoice(stream, onLevel, finish);
  signal.addEventListener("abort", finish, { once: true });

  const audio = new Promise<Blob>((resolve, reject) => {
    recorder.addEventListener("dataavailable", ({ data }) => parts.push(data));
    recorder.addEventListener("stop", () => {
      clearTimeout(timer);
      stopFollowing();
      closeStream();
      if (signal.aborted) reject(signal.reason as Error);
      else resolve(new Blob(parts, { type: recorder.mimeType }));
    });
  });
  recorder.start();
  return { audio, finish };
}

async function openMicrophone(): Promise<MediaStream> {
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    // Blocked, missing, or not offered at all by the browser.
    throw new ApiError("ask.noMicrophone");
  }
}
