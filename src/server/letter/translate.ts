import "server-only";
import { createHash } from "node:crypto";
import type { Block } from "@/domain/letter";
import { numbersIn } from "@/domain/numbers";
import type { Locale } from "@/i18n/locales";
import { sarvam } from "../sarvam";
import { SARVAM_LANGUAGES } from "../speech/languages";

/** Names a letter's translation by its language and its English words. */
export function letterId(locale: Locale, blocks: readonly Block[]): string {
  const words = blocks.filter(({ asPrinted }) => !asPrinted).map(({ text }) => text);
  return createHash("sha256")
    .update(JSON.stringify([locale, words]))
    .digest("hex")
    .slice(0, 24);
}

const sameNumbers = (a: string, b: string) => {
  const [first, second] = [numbersIn(a), numbersIn(b)];
  return first.size === second.size && [...first].every((number) => second.has(number));
};

/** Sarvam refuses a burst of requests, and a letter has about twenty paragraphs. */
const AT_ONCE = 4;

async function translateBlock(locale: Locale, { text, asPrinted }: Block): Promise<string> {
  if (asPrinted) return text;
  const { translated_text } = await sarvam().text.translate({
    input: text,
    source_language_code: "en-IN",
    target_language_code: SARVAM_LANGUAGES[locale],
    model: "sarvam-translate:v1",
    mode: "formal",
    numerals_format: "international",
  });
  const translated = translated_text.trim();
  if (translated !== "" && sameNumbers(text, translated)) return translated;
  console.warn("letter_translation_invalid", { locale });
  return text;
}

/**
 * Puts the letter into the reader's language with Sarvam Translate, so that
 * they know what they are sending. Words printed in their documents stay as
 * they are. A paragraph whose figures do not survive is left in English.
 */
export async function translateLetter(locale: Locale, blocks: readonly Block[]): Promise<string[]> {
  const translated: string[] = [];
  for (let start = 0; start < blocks.length; start += AT_ONCE) {
    const group = blocks.slice(start, start + AT_ONCE);
    translated.push(...(await Promise.all(group.map((block) => translateBlock(locale, block)))));
  }
  return translated;
}
