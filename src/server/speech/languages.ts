import type { Locale } from "@/i18n/locales";

/** Sarvam's code for each language. Odia is the one that differs from ours. */
export const SARVAM_LANGUAGES = {
  en: "en-IN",
  hi: "hi-IN",
  bn: "bn-IN",
  mr: "mr-IN",
  te: "te-IN",
  ta: "ta-IN",
  gu: "gu-IN",
  kn: "kn-IN",
  ml: "ml-IN",
  or: "od-IN",
  pa: "pa-IN",
} as const satisfies Record<Locale, string>;
