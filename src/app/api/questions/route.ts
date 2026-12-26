import { z } from "zod";
import { languageOf } from "@/domain/script";
import { getTranslate } from "@/i18n/load";
import { type Locale, LOCALES } from "@/i18n/locales";
import { answerQuestion } from "@/server/ask/answer";
import { signAnswer } from "@/server/ask/signature";
import { spendBudget } from "@/server/budget";
import { digestSchema } from "@/server/digest-schema";
import { assertSameOrigin, assertWithinRate } from "@/server/guard";
import { readJsonBody } from "@/server/json-body";
import { toErrorResponse } from "@/server/problem";

export const maxDuration = 120;

const requestSchema = z.object({
  locale: z.enum(Object.keys(LOCALES) as Locale[]),
  question: z.string().trim().min(2).max(300),
  digest: digestSchema,
});

/** Answers one question about a checked claim, in the language it was asked in. */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    assertWithinRate(request, "questions", 20, 10 * 60);
    const { question, digest, ...asked } = await readJsonBody(request, requestSchema, 256 * 1024);
    const locale = languageOf(question, asked.locale);
    await spendBudget("question");

    const answer = await answerQuestion(digest, question, locale);
    const text = answer?.text ?? (await getTranslate(locale))("ask.noAnswer");
    return Response.json(
      {
        text,
        locale,
        isAnswered: answer !== null,
        cutIds: answer?.cutIds ?? [],
        // Lets the speech route read this text aloud, and no other.
        signature: signAnswer(locale, text),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return toErrorResponse(error, "POST /api/questions");
  }
}
