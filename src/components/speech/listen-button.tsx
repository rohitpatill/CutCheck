"use client";

import type { Spoken } from "@/client/speech";
import { useTranslate } from "@/i18n/provider";
import type { Speech } from "./use-speech";

/** Seconds as 0:07. */
const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/** Reads findings aloud. The marker runs across the button as the clip plays. */
export function ListenButton({
  id,
  spoken,
  speech: { playback, toggle },
  about,
}: {
  id: string;
  spoken: Spoken;
  speech: Speech;
  /** What will be read, for screen readers. */
  about?: string;
}) {
  const t = useTranslate();
  const own = playback?.id === id ? playback : null;
  const isPlaying = own?.state === "playing" && !own.isPaused;
  const isLoading = own?.state === "loading";
  const label = t(isLoading ? "speech.stop" : isPlaying ? "speech.pause" : "speech.listen");
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <button
        type="button"
        onClick={() => toggle(id, spoken)}
        aria-label={about && `${label}: ${about}`}
        aria-busy={own?.state === "loading"}
        className="relative inline-flex h-11 items-center gap-2 overflow-hidden rounded-md border border-ink bg-sheet px-4 text-sm font-semibold transition-colors hover:bg-marker-soft"
      >
        {own?.state === "loading" && (
          <span aria-hidden className="reading-bar absolute inset-0 opacity-60" />
        )}
        {own?.state === "playing" && (
          <span
            aria-hidden
            className="absolute inset-0 origin-left bg-marker transition-transform duration-300 ease-linear"
            style={{ transform: `scaleX(${own.progress})` }}
          />
        )}
        <svg viewBox="0 0 20 20" className="relative size-4.5 fill-current" aria-hidden>
          {isLoading ? (
            <path d="M5 5h10v10H5z" />
          ) : isPlaying ? (
            <path d="M5 4h3.6v12H5zm6.4 0H15v12h-3.6z" />
          ) : (
            <path d="M9 3.5 5.2 7H2v6h3.2L9 16.5zM12 6.8v1.7a2 2 0 0 1 0 3v1.7a3.6 3.6 0 0 0 0-6.4zm0-3.3v1.6a5.4 5.4 0 0 1 0 9.8v1.6a7 7 0 0 0 0-13z" />
          )}
        </svg>
        <span className="relative">{label}</span>
      </button>
      {own?.state === "playing" && (
        <span className="amount text-sm text-ink-soft" aria-hidden>
          {clock(own.elapsed)}
          {own.length !== null && ` / ${clock(own.length)}`}
        </span>
      )}
      {own?.state === "failed" && (
        <p role="alert" className="text-sm text-red">
          {t(own.error)}
        </p>
      )}
    </div>
  );
}
