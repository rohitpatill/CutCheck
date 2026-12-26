import type { Cut, Digest } from "@/domain/digest";
import type { Locale } from "@/i18n/locales";
import { ApiError, requestApi } from "./api";

export type Spoken =
  | { digest: Digest }
  | { cut: Cut }
  /** An answer is read in its own language, which may not be the page's. */
  | { answer: { text: string; signature: string }; locale: Locale };

const MP3 = "audio/mpeg";
const GIVE_UP_AFTER_MS = 12_000;

/** A stream can go quiet without closing. Waiting longer than this never helped. */
function withinTime<T>(work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const tooSlow = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new ApiError("speech.failed")), GIVE_UP_AFTER_MS);
  });
  return Promise.race([work, tooSlow]).finally(() => clearTimeout(timer));
}

/** Safari on iPhone has its own version of MediaSource. */
function mediaSource(): typeof MediaSource | null {
  const { ManagedMediaSource } = window as { ManagedMediaSource?: typeof MediaSource };
  const Source = ManagedMediaSource ?? window.MediaSource;
  return Source?.isTypeSupported(MP3) ? Source : null;
}

const once = (target: EventTarget, event: string, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    target.addEventListener(event, () => resolve(), { once: true, signal });
    signal.addEventListener("abort", () => reject(signal.reason as Error), { once: true });
  });

/**
 * Reads findings or an answer aloud. Playback starts with the first bytes where the browser
 * allows it, and otherwise when the whole clip is here. Resolves once it has
 * all been loaded; the audio element reports the rest.
 */
export async function speak(
  audio: HTMLAudioElement,
  locale: Locale,
  spoken: Spoken,
  signal: AbortSignal,
): Promise<void> {
  const request = () =>
    requestApi("/api/speech", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale, ...spoken }),
      signal,
    });
  const open = (source: MediaSource | Blob) => {
    const url = URL.createObjectURL(source);
    signal.addEventListener("abort", () => URL.revokeObjectURL(url), { once: true });
    audio.src = url;
    return audio.play();
  };

  const Source = mediaSource();
  if (!Source) {
    const response = await withinTime(request());
    return open(new Blob([await withinTime(response.arrayBuffer())], { type: MP3 }));
  }

  // Safari only allows sound that starts inside the click, so play() comes first
  // and waits for the data.
  const source = new Source();
  const opened = once(source, "sourceopen", signal);
  audio.disableRemotePlayback = true;
  const playing = open(source);

  const load = async () => {
    const [response] = await withinTime(Promise.all([request(), opened]));
    const buffer = source.addSourceBuffer(MP3);
    const reader = response.body!.getReader();
    for (;;) {
      const { value, done } = await withinTime(reader.read());
      if (done) break;
      const appended = once(buffer, "updateend", signal);
      buffer.appendBuffer(value);
      await appended;
    }
    source.endOfStream();
  };
  await Promise.all([load(), playing]);
}
