"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { errorKeyOr } from "@/client/api";
import { speak, type Spoken } from "@/client/speech";
import type { MessageKey } from "@/i18n/messages/en";
import { useLanguage } from "@/i18n/provider";

export type Playback =
  | { state: "loading"; id: string }
  | { state: "playing"; id: string; progress: number }
  | { state: "failed"; id: string; error: MessageKey };

export interface Speech {
  playback: Playback | null;
  /** Starts a clip, or stops it if it is the one playing. */
  toggle: (id: string, spoken: Spoken) => void;
  stop: () => void;
}

/** One voice for the whole page: starting a clip stops the one before it. */
export function useSpeech(): Speech {
  const { locale } = useLanguage();
  const [playback, setPlayback] = useState<Playback | null>(null);
  const current = useRef<{ id: string; controller: AbortController; audio: HTMLAudioElement }>(
    undefined,
  );

  const stop = useCallback(() => {
    current.current?.controller.abort();
    current.current?.audio.pause();
    current.current = undefined;
    setPlayback(null);
  }, []);

  // Also stops when the language changes, because the words are then different.
  useEffect(() => stop, [locale, stop]);

  const toggle = useCallback(
    (id: string, spoken: Spoken) => {
      const isSame = current.current?.id === id;
      stop();
      if (isSame) return;

      const controller = new AbortController();
      const { signal } = controller;
      const audio = new Audio();
      current.current = { id, controller, audio };
      setPlayback({ state: "loading", id });

      const fail = (error: unknown) => {
        if (signal.aborted) return;
        stop();
        // The browser wants a click before it plays sound. The button is still there.
        if (error instanceof DOMException && error.name === "NotAllowedError") return;
        setPlayback({ state: "failed", id, error: errorKeyOr(error, "speech.failed") });
      };
      const showProgress = () => {
        const { currentTime, duration } = audio;
        const progress = Number.isFinite(duration) && duration > 0 ? currentTime / duration : 0;
        setPlayback({ state: "playing", id, progress });
      };
      audio.addEventListener("playing", showProgress, { signal });
      audio.addEventListener("timeupdate", showProgress, { signal });
      audio.addEventListener("ended", stop, { signal });
      audio.addEventListener("error", () => fail(audio.error), { signal });
      speak(audio, locale, spoken, signal).catch(fail);
    },
    [locale, stop],
  );

  return { playback, toggle, stop };
}
