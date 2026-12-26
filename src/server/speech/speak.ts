import "server-only";
import { createHash } from "node:crypto";
import type { Locale } from "@/i18n/locales";
import { sarvam } from "../sarvam";
import { forVoice } from "./pronounce";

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

/** A native voice for every language, in an insurance or customer-care style if there is one. */
const VOICES: Record<Locale, string> = {
  en: "sanchita_en_insurance",
  hi: "ritu_hi_insurance",
  bn: "roopa_bn_conversational",
  mr: "ritu_mr_insurance",
  te: "bindu_te_customer",
  ta: "nila_ta_customer",
  gu: "pooja_gu_customer",
  kn: "spoorthi_kn_customer",
  ml: "nimisha_ml_companion",
  or: "snigdha_or_customer",
  pa: "anand_pa_customer",
};

const MODEL = "bulbul:v4-flash";

/** Names a clip by everything that changes how it sounds. */
export function speechId(locale: Locale, text: string): string {
  return createHash("sha256")
    .update(JSON.stringify([MODEL, VOICES[locale], forVoice(locale, text)]))
    .digest("hex")
    .slice(0, 16);
}

/** Reads text aloud as MP3. The audio starts to arrive in about half a second. */
export async function speak(locale: Locale, text: string) {
  const response = await sarvam().textToSpeech.convertStream({
    model: MODEL,
    text: forVoice(locale, text),
    language_code: SARVAM_LANGUAGES[locale],
    // Voices added in December 2026 are missing from the SDK's list.
    speaker: VOICES[locale] as "simran_en_customer",
    // Reads ₹1,57,850 and 37.5% as words.
    enable_preprocessing: true,
    speech_sample_rate: 24000,
    output_audio_codec: "mp3",
    output_audio_bitrate: "64k",
  });
  return response.stream();
}
