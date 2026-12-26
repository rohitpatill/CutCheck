import { z } from "zod";
import recorded from "@/data/recorded-speech.json";
import { getTranslate } from "@/i18n/load";
import { type Locale, LOCALES } from "@/i18n/locales";
import { speakCut, speakResult } from "@/i18n/spoken";
import { spendBudget } from "@/server/budget";
import { cutSchema, digestSchema } from "@/server/digest-schema";
import { assertSameOrigin, assertWithinRate } from "@/server/guard";
import { readJsonBody } from "@/server/json-body";
import { toErrorResponse } from "@/server/problem";
import { speak, speechId } from "@/server/speech/speak";

export const maxDuration = 60;

const MAX_BODY_BYTES = 256 * 1024;
const recordings = new Set<string>(recorded);

const locale = z.enum(Object.keys(LOCALES) as Locale[]);
const requestSchema = z.union([
  z.object({ locale, digest: digestSchema }),
  z.object({ locale, cut: cutSchema }),
]);

/**
 * Reads a result or one deduction aloud. The browser sends findings, never the
 * words to say: they are put together here from the same messages the screen uses.
 */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    assertWithinRate(request, "speech", 40, 10 * 60);
    const wanted = await readJsonBody(request, requestSchema, MAX_BODY_BYTES);
    const t = await getTranslate(wanted.locale);
    const text = "cut" in wanted ? speakCut(t, wanted.cut) : speakResult(t, wanted.digest);

    const id = speechId(wanted.locale, text);
    if (recordings.has(id)) {
      return new Response(null, { status: 303, headers: { Location: `/speech/${id}.mp3` } });
    }
    await spendBudget("speech");
    return new Response(await speak(wanted.locale, text), {
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store, no-transform",
        "X-Speech-Id": id,
      },
    });
  } catch (error) {
    return toErrorResponse(error, "POST /api/speech");
  }
}
