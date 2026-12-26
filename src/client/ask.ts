import type { Digest } from "@/domain/digest";
import type { Locale } from "@/i18n/locales";
import { ApiError, callApi } from "./api";

export interface Answer {
  text: string;
  /** The language of the answer: the one the question was asked in. */
  locale: Locale;
  /** False when the claim does not hold the answer. The text then says so. */
  isAnswered: boolean;
  cutIds: string[];
  signature: string;
}

export function askQuestion(
  digest: Digest,
  question: string,
  locale: Locale,
  signal: AbortSignal,
): Promise<Answer> {
  return callApi<Answer>("/api/questions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ digest, question, locale }),
    signal,
  });
}

export interface Heard {
  text: string;
  /** The language that was spoken. */
  locale: Locale;
}

/** Turns a recording into text. Fails when no words were heard. */
export async function writeDown(audio: Blob, locale: Locale, signal: AbortSignal): Promise<Heard> {
  const form = new FormData();
  form.set("locale", locale);
  form.set("audio", audio, "question");
  const heard = await callApi<Heard>("/api/transcripts", {
    method: "POST",
    body: form,
    signal,
  });
  if (heard.text.length < 2) throw new ApiError("ask.unheard");
  return { ...heard, text: heard.text.slice(0, 300) };
}
