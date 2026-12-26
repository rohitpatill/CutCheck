/**
 * Drafts missing interface messages in every language with Sarvam 105B.
 * Existing messages are never overwritten, so corrections made by hand stay.
 * Read every draft before committing it.
 *
 *   node --env-file=.env.local scripts/translate.mjs [language ...]
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { SarvamAIClient } from "sarvamai";
import { en } from "../src/i18n/messages/en.ts";

const LANGUAGES = {
  hi: "Hindi",
  bn: "Bengali",
  mr: "Marathi",
  te: "Telugu",
  ta: "Tamil",
  gu: "Gujarati",
  kn: "Kannada",
  ml: "Malayalam",
  or: "Odia",
  pa: "Punjabi (Gurmukhi script)",
};
const BATCH = 24;
const folder = path.resolve(import.meta.dirname, "../src/i18n/messages");
const client = new SarvamAIClient({ apiSubscriptionKey: process.env.SARVAM_API_KEY });

const system = (
  language,
) => `You translate the interface of an Indian web app into ${language}. The app helps ordinary families check why a health insurer paid less than they claimed.

- Write the way a helpful, educated person speaks to a relative: clear, polite, everyday ${language}. Avoid heavy Sanskritised or bureaucratic words and avoid word-for-word translation.
- Keep common English words that people really use, written in ${language} script, such as policy, claim, bill, file, page, room rent, co-payment, insurer or insurance company.
- "cut" and "deduction" both mean money the insurer took off the claim. Use one natural word for both.
- "clause" is a numbered term in the policy. "Settlement letter" is the insurer's letter saying what it paid.
- Stamps such as "Backed by your policy" are short labels. "Backed" means the policy supports the insurer's cut. "Contradicted" means the policy goes against the cut. "Can't tell" means there is not enough information.
- Keep every {placeholder} exactly as it is, in English letters. Keep the names CutCheck, Sarvam AI, PDF, JPG, PNG and MB in Latin letters. Use the digits 0-9.
- Buttons stay short.

Reply with only a JSON object that has the same keys as the input.`;

const placeholders = (text) => (text.match(/\{\w+\}/g) ?? []).sort().join();

async function draft(language, batch) {
  for (const reasoning of ["low", null]) {
    const response = await client.chat.completions({
      model: "sarvam-105b",
      messages: [
        { role: "system", content: system(language) },
        { role: "user", content: JSON.stringify(batch) },
      ],
      temperature: 0.3,
      reasoning_effort: reasoning,
      max_tokens: 12_000,
    });
    const content = response.choices[0]?.message.content ?? "";
    try {
      const reply = JSON.parse(content.slice(content.indexOf("{"), content.lastIndexOf("}") + 1));
      const isComplete = Object.entries(batch).every(
        ([key, text]) =>
          typeof reply[key] === "string" && placeholders(reply[key]) === placeholders(text),
      );
      if (isComplete) return Object.fromEntries(Object.keys(batch).map((key) => [key, reply[key]]));
    } catch {
      // Fall through to the second attempt.
    }
  }
  console.warn(`${language}: left ${Object.keys(batch).length} messages undone`);
  return {};
}

const wanted = process.argv.slice(2);
await Promise.all(
  Object.entries(LANGUAGES)
    .filter(([code]) => wanted.length === 0 || wanted.includes(code))
    .map(async ([code, language]) => {
      const file = path.join(folder, `${code}.json`);
      const done = JSON.parse(await readFile(file, "utf8").catch(() => "{}"));
      const missing = Object.entries(en).filter(([key]) => !done[key]);
      const batches = Array.from({ length: Math.ceil(missing.length / BATCH) }, (_, index) =>
        Object.fromEntries(missing.slice(index * BATCH, (index + 1) * BATCH)),
      );
      for (const drafted of await Promise.all(batches.map((batch) => draft(language, batch)))) {
        Object.assign(done, drafted);
      }
      const ordered = Object.fromEntries(
        Object.keys(en).flatMap((key) => (done[key] ? [[key, done[key]]] : [])),
      );
      await writeFile(file, `${JSON.stringify(ordered, null, 2)}\n`);
      console.log(code, Object.keys(ordered).length, "of", Object.keys(en).length);
    }),
);
