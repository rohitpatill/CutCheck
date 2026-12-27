import { z } from "zod";
import recorded from "@/data/recorded-letters.json";
import { draftLetter } from "@/domain/letter";
import { type Locale, LOCALES } from "@/i18n/locales";
import { spendBudget } from "@/server/budget";
import { digestSchema } from "@/server/digest-schema";
import { assertSameOrigin, assertWithinRate } from "@/server/guard";
import { readJsonBody } from "@/server/json-body";
import { letterId, translateLetter } from "@/server/letter/translate";
import { Problem, toErrorResponse } from "@/server/problem";

export const maxDuration = 60;

const recordings: Record<string, string[] | undefined> = recorded;
const name = z.string().max(200).nullable();
const requestSchema = z.object({
  locale: z.enum(Object.keys(LOCALES).filter((code) => code !== "en") as Exclude<Locale, "en">[]),
  today: z.iso.date(),
  digest: digestSchema,
  parties: z.object({ insurer: name, claimNumber: name, policyNumber: name, patient: name }),
});

/**
 * Returns the dispute letter in the reader's language. The letter is drafted
 * here from the checked claim, never taken from the browser, so the route
 * cannot be used to translate a text of someone's own.
 */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    assertWithinRate(request, "letters", 10, 10 * 60);
    const { locale, today, digest, parties } = await readJsonBody(
      request,
      requestSchema,
      256 * 1024,
    );
    const letter = draftLetter(digest, parties, today);
    if (!letter) throw new Problem("bad_request", 400, "This claim needs no letter.");

    const id = letterId(locale, letter);
    const stored = recordings[id];
    if (!stored) await spendBudget("letter");
    const translated = stored ?? (await translateLetter(locale, letter));
    // Printed words, such as today's date, always come from the letter as drafted now.
    const blocks = letter.map(({ text, asPrinted }, index) =>
      asPrinted ? text : (translated[index] ?? text),
    );
    return Response.json({ id, blocks }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return toErrorResponse(error, "POST /api/letters");
  }
}
