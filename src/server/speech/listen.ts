import "server-only";
import type { Locale } from "@/i18n/locales";
import { LOCALES } from "@/i18n/locales";
import { Problem } from "../problem";
import { sarvam } from "../sarvam";
import { SARVAM_LANGUAGES } from "./languages";

/** Half a minute of speech from any browser is far below this. */
const MAX_AUDIO_BYTES = 2 * 1024 * 1024;

/** What browsers record: WebM or Ogg in Chrome and Firefox, MP4 in Safari. */
const SIGNATURES = [
  { contentType: "audio/webm", extension: "webm", at: 0, magic: [0x1a, 0x45, 0xdf, 0xa3] },
  { contentType: "audio/ogg", extension: "ogg", at: 0, magic: [0x4f, 0x67, 0x67, 0x53] },
  { contentType: "audio/mp4", extension: "m4a", at: 4, magic: [0x66, 0x74, 0x79, 0x70] },
] as const;

/** Trusts the leading bytes, not the type the browser claims. */
export function identifyAudio(bytes: Uint8Array) {
  return (
    SIGNATURES.find(({ at, magic }) => magic.every((byte, index) => bytes[at + index] === byte)) ??
    null
  );
}

export interface Recording {
  locale: Locale;
  bytes: Uint8Array;
}

export async function readRecording(request: Request): Promise<Recording> {
  const tooLarge = new Problem("file_too_large", 413, "This recording is too long.");
  if (Number(request.headers.get("content-length")) > MAX_AUDIO_BYTES + 10_000) throw tooLarge;

  const form = await request.formData().catch(() => {
    throw new Problem("bad_request", 400, "The recording was incomplete. Try again.");
  });
  const locale = (Object.keys(LOCALES) as Locale[]).find((code) => code === form.get("locale"));
  const audio = form.get("audio");
  if (!locale || !(audio instanceof File) || audio.size === 0) {
    throw new Problem("bad_request", 400, "The recording was incomplete. Try again.");
  }
  if (audio.size > MAX_AUDIO_BYTES) throw tooLarge;
  return { locale, bytes: new Uint8Array(await audio.arrayBuffer()) };
}

/** Words people say about claims that a general model may mishear. */
const KEYTERMS = [
  "co-payment",
  "room rent",
  "implants",
  "pharmacy",
  "diagnostics",
  "deduction",
  "claim",
  "clause",
  "ombudsman",
  "CutCheck",
];

/** Writes down a spoken question of up to 30 seconds. Empty when nothing was said. */
export async function transcribe({ locale, bytes }: Recording): Promise<string> {
  const type = identifyAudio(bytes);
  if (!type) throw new Problem("unsupported_file", 415, "This recording could not be read.");
  const { transcript } = await sarvam().speechToText.transcribe({
    file: {
      data: bytes,
      filename: `question.${type.extension}`,
      contentType: type.contentType,
    },
    model: "saaras:v4",
    mode: "transcribe",
    // Many people read English and speak another language, so English is not assumed.
    language_code: locale === "en" ? "unknown" : SARVAM_LANGUAGES[locale],
    keyterms: KEYTERMS,
  });
  return transcript.trim();
}
