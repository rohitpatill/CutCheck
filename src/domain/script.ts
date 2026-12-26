import type { Locale } from "@/i18n/locales";

/** The Unicode block of each script we answer in. Devanagari serves Hindi and Marathi. */
const SCRIPTS: readonly (readonly [RegExp, Locale])[] = [
  [/[\u0900-\u097F]/g, "hi"],
  [/[\u0980-\u09FF]/g, "bn"],
  [/[\u0A00-\u0A7F]/g, "pa"],
  [/[\u0A80-\u0AFF]/g, "gu"],
  [/[\u0B00-\u0B7F]/g, "or"],
  [/[\u0B80-\u0BFF]/g, "ta"],
  [/[\u0C00-\u0C7F]/g, "te"],
  [/[\u0C80-\u0CFF]/g, "kn"],
  [/[\u0D00-\u0D7F]/g, "ml"],
];

/** Letters and words that Marathi uses and Hindi does not. */
const MARATHI = /ळ|आहे|आणि|नाही|काय|माझ|तुमच|झाल|कापल|मध्ये|साठी|करायच|हवे/;

/**
 * The language to answer a question in. A question written in an Indian script
 * is answered in that language, whatever the page is set to. Latin letters do
 * not tell: people type Hindi that way too, so the page's language stands.
 */
export function languageOf(question: string, fallback: Locale): Locale {
  const [count, script] = SCRIPTS.map(
    ([letters, locale]) => [question.match(letters)?.length ?? 0, locale] as const,
  ).reduce((most, next) => (next[0] > most[0] ? next : most));
  const latin = question.match(/[a-z]/gi)?.length ?? 0;
  if (count === 0 || count < latin) return fallback;
  if (script !== "hi") return script;
  if (fallback === "hi" || fallback === "mr") return fallback;
  return MARATHI.test(question) ? "mr" : "hi";
}
