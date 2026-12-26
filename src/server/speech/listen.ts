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

export interface Heard {
  text: string;
  /** The language that was spoken, or the page's when it is not one of ours. */
  locale: Locale;
}

const LOCALE_OF = new Map<string, Locale>(
  (Object.entries(SARVAM_LANGUAGES) as [Locale, string][]).map(([locale, code]) => [code, locale]),
);

/**
 * Writes down a spoken question of up to 30 seconds. Empty when nothing was
 * said. Sarvam works out the language, because people often speak another one
 * than the page is set to and expect the answer in it.
 */
export async function transcribe({ locale, bytes }: Recording): Promise<Heard> {
  const type = identifyAudio(bytes);
  if (!type) throw new Problem("unsupported_file", 415, "This recording could not be read.");
  const { transcript, language_code } = await sarvam().speechToText.transcribe({
    file: {
      data: bytes,
      filename: `question.${type.extension}`,
      contentType: type.contentType,
    },
    model: "saaras:v4",
    mode: "transcribe",
    language_code: "unknown",
    keyterms: KEYTERMS,
  });
  return { text: transcript.trim(), locale: LOCALE_OF.get(language_code ?? "") ?? locale };
}
