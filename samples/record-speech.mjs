/**
 * Stores the sample claim's audio so that it starts at once and costs nothing.
 * The server names each clip after its words, so a changed sentence is simply
 * read live until this runs again.
 *
 *   npm run dev, then: npm run samples:speech
 */
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { runnerImport } from "vite";

const base = process.env.BASE_URL ?? "http://localhost:3000";
const root = path.resolve(import.meta.dirname, "..");
const folder = path.join(root, "public/speech");
const list = path.join(root, "src/data/recorded-speech.json");

const load = async (file) => (await runnerImport(path.join(root, file))).module;
const { toDigest } = await load("src/domain/digest.ts");
const { LOCALES } = await load("src/i18n/locales.ts");

const sample = JSON.parse(await readFile(path.join(root, "src/data/sample-claim.json"), "utf8"));
const digest = toDigest(sample.claim, sample.findings);

/** Every language has the whole result. The single cuts are stored for the two most used. */
const wanted = [
  ...Object.keys(LOCALES).map((locale) => ({ locale, digest })),
  ...["en", "hi"].flatMap((locale) => digest.cuts.map((cut) => ({ locale, cut }))),
];

async function record(request, attempts = 3) {
  try {
    return await fetchClip(request);
  } catch (error) {
    // Now and then a stream stops half way.
    if (attempts === 1) throw error;
    return record(request, attempts - 1);
  }
}

async function fetchClip(request) {
  const response = await fetch(`${base}/api/speech`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
    signal: AbortSignal.timeout(25_000),
  });
  if (!response.ok) throw new Error(`${request.locale}: ${await response.text()}`);
  const id = response.headers.get("x-speech-id") ?? path.basename(response.url, ".mp3");
  await writeFile(path.join(folder, `${id}.mp3`), Buffer.from(await response.arrayBuffer()));
  return id;
}

await mkdir(folder, { recursive: true });
const ids = [];
const save = () => writeFile(list, `${JSON.stringify([...ids].sort(), null, 2)}\n`);
while (wanted.length > 0) {
  ids.push(...(await Promise.all(wanted.splice(0, 5).map((request) => record(request)))));
  // Kept after every batch, so a run that stops can be started again.
  await save();
}

for (const file of await readdir(folder)) {
  if (!ids.includes(path.basename(file, ".mp3"))) await rm(path.join(folder, file));
}
console.log(`Stored ${ids.length} clips.`);
