import { z } from "zod";
import recorded from "@/data/recorded-speech.json";
import { getTranslate } from "@/i18n/load";
import { type Locale, LOCALES } from "@/i18n/locales";
import { speakCut, speakResult } from "@/i18n/spoken";
import { isSignedAnswer } from "@/server/ask/signature";
import { spendBudget } from "@/server/budget";
import { cutSchema, digestSchema } from "@/server/digest-schema";
import { assertSameOrigin, assertWithinRate } from "@/server/guard";
import { readJsonBody } from "@/server/json-body";
import { Problem, toErrorResponse } from "@/server/problem";
import { speak, speechId } from "@/server/speech/speak";

export const maxDuration = 60;

const MAX_BODY_BYTES = 256 * 1024;
const recordings = new Set<string>(recorded);

const locale = z.enum(Object.keys(LOCALES) as Locale[]);
const requestSchema = z.union([
  z.object({ locale, digest: digestSchema }),
  z.object({ locale, cut: cutSchema }),
  z.object({ locale, answer: z.object({ text: z.string().max(2000), signature: z.string() }) }),
]);

/** The words to say, put together here from the same messages the screen uses. */
async function wordsFor(wanted: z.infer<typeof requestSchema>): Promise<string> {
  if ("answer" in wanted) {
    const { text, signature } = wanted.answer;
    if (!isSignedAnswer(wanted.locale, text, signature)) {
      throw new Problem("forbidden", 403, "This text did not come from CutCheck.");
    }
    return text;
  }
  const t = await getTranslate(wanted.locale);
  return "cut" in wanted ? speakCut(t, wanted.cut) : speakResult(t, wanted.digest);
}

/**
 * Reads a result, one deduction or an answer aloud. The browser sends findings,
 * or an answer this server has signed, so nobody can use the voice for a text
 * of their own.
 */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    assertWithinRate(request, "speech", 40, 10 * 60);
    const wanted = await readJsonBody(request, requestSchema, MAX_BODY_BYTES);
    const text = await wordsFor(wanted);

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
