/**
 * Stores the sample claim's letter in every language, so that the sample shows
 * it at once and costs nothing. The server names a translation after the
 * letter's English words, so a changed sentence is simply translated live
 * until this runs again.
 *
 *   npm run dev, then: npm run samples:letters
 *   Name languages to record only those: npm run samples:letters -- hi ta
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { runnerImport } from "vite";

const base = process.env.BASE_URL ?? "http://localhost:3000";
const root = path.resolve(import.meta.dirname, "..");
const list = path.join(root, "src/data/recorded-letters.json");

const load = async (file) => (await runnerImport(path.join(root, file))).module;
const { toDigest } = await load("src/domain/digest.ts");
const { LOCALES } = await load("src/i18n/locales.ts");

const sample = JSON.parse(await readFile(path.join(root, "src/data/sample-claim.json"), "utf8"));
const digest = toDigest(sample.claim, sample.findings);
const { insurer, claimNumber, policyNumber, patient } = sample.claim.letter;
const parties = { insurer, claimNumber, policyNumber, patient };
const today = new Date().toISOString().slice(0, 10);

const named = process.argv.slice(2);
const locales = Object.keys(LOCALES).filter(
  (locale) => locale !== "en" && (named.length === 0 || named.includes(locale)),
);

const recorded = named.length === 0 ? {} : JSON.parse(await readFile(list, "utf8"));
for (const locale of locales) {
  const response = await fetch(`${base}/api/letters`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Forwarded-For": crypto.randomUUID() },
    body: JSON.stringify({ locale, today, digest, parties }),
  });
  const { id, blocks, error } = await response.json();
  if (error) throw new Error(`${locale}: ${error.message}`);
  recorded[id] = blocks;
  console.log(locale, id, blocks.length, "paragraphs");
  await writeFile(list, `${JSON.stringify(recorded, null, 2)}\n`);
}
