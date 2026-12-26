import "server-only";
import { strayNumbers } from "@/domain/numbers";
import { getTranslate } from "@/i18n/load";
import type { Locale } from "@/i18n/locales";
import { en, type MessageKey } from "@/i18n/messages/en";
import { sarvam } from "../sarvam";

const LANGUAGE_NAMES: Record<Exclude<Locale, "en">, string> = {
  hi: "Hindi",
  bn: "Bengali",
  mr: "Marathi",
  te: "Telugu",
  ta: "Tamil",
  gu: "Gujarati",
  kn: "Kannada",
  ml: "Malayalam",
  or: "Odia",
  pa: "Punjabi",
};

/** Sentences of our own that show the model which words and tone the app uses. */
const EXAMPLES: readonly MessageKey[] = [
  "reason.proportion-not-allowed-here",
  "reason.no-rate-comparison",
  "reason.no-clause-given",
  "reason.condition-not-in-documents",
  "reason.room-rent-matches-limit",
  "reason.copay-over-deducted",
  "stamp.contradicted",
  "stamp.unexplained",
  "case.copay",
  "case.disclaimer",
];

const ATTEMPTS = 2;

/** Faithful translations scored above 0.85 in tests, wrong ones below 0.45. */
const CLEAR_MARGIN = 0.6;

/** Asks Sarvam Prism, both ways round, whether two texts say the same. */
async function saysTheSame(english: string, translation: string): Promise<boolean> {
  const { answers } = await sarvam().decisions.create({
    model: "sarvam-prism",
    state: { english, translation },
    questions: {
      same: {
        type: "noul",
        instructions:
          "Does the translation say the same as the English text, with nothing added, left out or changed?",
      },
      differs: {
        type: "noul",
        instructions:
          "Does the translation add, leave out or change something that the English text says?",
      },
    },
  });
  const { same, differs } = answers;
  return same?.type === "noul" && differs?.type === "noul"
    ? same.noul - differs.noul >= CLEAR_MARGIN
    : false;
}

/**
 * Puts a checked English answer into the reader's language. The result must
 * keep every number, add none beyond a spelt-out digit ("one year" as "1 year")
 * and pass a second model. If that fails twice the reader gets the English,
 * which is right.
 */
export async function translateAnswer(locale: Locale, text: string): Promise<string> {
  if (locale === "en") return text;
  const language = LANGUAGE_NAMES[locale];
  const t = await getTranslate(locale);
  // As earlier turns of the chat. Listed in the prompt, the model copied them into answers.
  const examples = EXAMPLES.flatMap((key) => [
    { role: "user" as const, content: en[key] },
    { role: "assistant" as const, content: t(key) },
  ]);

  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    const response = await sarvam().chat.completions({
      model: "sarvam-105b",
      messages: [
        {
          role: "system",
          content: `Translate each message from English into everyday ${language}, for a person reading about their own insurance claim. Say exactly what the message says: add nothing and leave nothing out. Keep every number, ₹ amount and clause number as written, in the digits 0 to 9. Keep to the words and tone of your earlier translations. Reply with the translation only.`,
        },
        ...examples,
        { role: "user", content: text },
      ],
      temperature: 0.2,
      // The API turns reasoning off with null and rejects the SDK's own "none".
      reasoning_effort: null as unknown as "low",
      max_tokens: 2_000,
    });
    const translated = response.choices[0]?.message.content?.trim() ?? "";
    const isFaithful =
      translated !== "" &&
      strayNumbers(text, translated).length === 0 &&
      strayNumbers(translated, text).every((number) => number.length === 1) &&
      (await saysTheSame(text, translated));
    if (isFaithful) return translated;
    console.warn("answer_translation_invalid", { locale });
  }
  return text;
}
