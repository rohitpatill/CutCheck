import type { Locale } from "@/i18n/locales";

/** One hundred to nine hundred in Kannada, in the form that takes a number after it. */
const KANNADA_HUNDREDS = [
  "ನೂರ",
  "ಇನ್ನೂರ",
  "ಮುನ್ನೂರ",
  "ನಾನ್ನೂರ",
  "ಐನೂರ",
  "ಆರುನೂರ",
  "ಏಳುನೂರ",
  "ಎಂಟುನೂರ",
  "ಒಂಬೈನೂರ",
];

/**
 * Bulbul reads ₹3,15,350 in Kannada as 3,15,300: it drops the fifty after a
 * hundred, in every voice (found on 26 Dec 2026). Those last digits go as words.
 */
function spellKannadaFifties(text: string): string {
  return text.replace(/₹(?:([\d,]+),)?([1-9])50(?![\d,]*\d|\.\d)/g, (_, thousands, hundreds) => {
    const words = `${KANNADA_HUNDREDS[Number(hundreds) - 1]} ಐವತ್ತು ರೂಪಾಯಿ`;
    return thousands ? `${thousands},000 ${words}` : words;
  });
}

/** Rewrites what the voice would otherwise read wrongly. */
export function forVoice(locale: Locale, text: string): string {
  return locale === "kn" ? spellKannadaFifties(text) : text;
}
