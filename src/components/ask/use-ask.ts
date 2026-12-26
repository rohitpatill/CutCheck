"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, errorKeyOr } from "@/client/api";
import { type Answer, askQuestion, writeDown } from "@/client/ask";
import { startRecording } from "@/client/record";
import type { Digest } from "@/domain/digest";
import type { MessageKey } from "@/i18n/messages/en";
import { useLanguage } from "@/i18n/provider";

export type Asking =
  | { state: "idle" }
  | { state: "listening"; finish: () => void }
  | { state: "hearing" }
  | { state: "thinking"; question: string }
  | { state: "answered"; question: string; answer: Answer }
  | { state: "failed"; error: MessageKey };

function explain(error: unknown): MessageKey {
  if (error instanceof ApiError && error.key.startsWith("ask.")) return error.key;
  return errorKeyOr(error, "ask.failed");
}

/** One question at a time. A new one replaces the last. */
export function useAsk(digest: Digest, onSpokenAnswer: (answer: Answer) => void) {
  const { locale } = useLanguage();
  const [asking, setAsking] = useState<Asking>({ state: "idle" });
  const controller = useRef<AbortController>(undefined);

  useEffect(() => () => controller.current?.abort(), []);

  const run = useCallback(
    async (steps: (update: (next: Asking) => void, signal: AbortSignal) => Promise<void>) => {
      controller.current?.abort();
      const current = new AbortController();
      controller.current = current;
      const update = (next: Asking) => {
        if (!current.signal.aborted) setAsking(next);
      };
      try {
        await steps(update, current.signal);
      } catch (error) {
        update({ state: "failed", error: explain(error) });
      }
    },
    [],
  );

  const ask = (question: string) =>
    run(async (update, signal) => {
      update({ state: "thinking", question });
      const answer = await askQuestion(digest, question, locale, signal);
      update({ state: "answered", question, answer });
    });

  const askAloud = () =>
    run(async (update, signal) => {
      const { audio, finish } = await startRecording(signal);
      update({ state: "listening", finish });
      const recording = await audio;
      update({ state: "hearing" });
      const question = await writeDown(recording, locale, signal);
      update({ state: "thinking", question });
      const answer = await askQuestion(digest, question, locale, signal);
      update({ state: "answered", question, answer });
      if (!signal.aborted) onSpokenAnswer(answer);
    });

  return { asking, ask, askAloud };
}
