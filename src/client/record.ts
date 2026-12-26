import { ApiError } from "./api";

/** Sarvam reads clips of up to 30 seconds. */
const LONGEST_MS = 28_000;

export interface Recording {
  /** Settles when the user or the time limit ends the recording. */
  audio: Promise<Blob>;
  finish: () => void;
}

/** Opens the microphone. Aborting closes it and throws the recording away. */
export async function startRecording(signal: AbortSignal): Promise<Recording> {
  const stream = await openMicrophone();
  const close = () => stream.getTracks().forEach((track) => track.stop());
  if (signal.aborted) {
    close();
    throw signal.reason as Error;
  }

  const recorder = new MediaRecorder(stream);
  const parts: Blob[] = [];
  const finish = () => {
    if (recorder.state !== "inactive") recorder.stop();
  };
  const timer = setTimeout(finish, LONGEST_MS);
  signal.addEventListener("abort", finish, { once: true });

  const audio = new Promise<Blob>((resolve, reject) => {
    recorder.addEventListener("dataavailable", ({ data }) => parts.push(data));
    recorder.addEventListener("stop", () => {
      clearTimeout(timer);
      close();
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
