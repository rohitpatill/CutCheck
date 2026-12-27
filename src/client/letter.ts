import type { IsoDate } from "@/domain/claim";
import type { Digest } from "@/domain/digest";
import type { Parties } from "@/domain/letter";
import type { Locale } from "@/i18n/locales";
import { callApi } from "./api";

/** The dispute letter in the reader's language, paragraph for paragraph. */
export async function translateLetter(
  locale: Locale,
  today: IsoDate,
  digest: Digest,
  parties: Parties,
  signal: AbortSignal,
): Promise<string[]> {
  const { blocks } = await callApi<{ blocks: string[] }>("/api/letters", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ locale, today, digest, parties }),
    signal,
  });
  return blocks;
}
