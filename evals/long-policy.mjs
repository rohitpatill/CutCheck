/**
 * Checks the sample claim against a 42-page version of its policy. The long
 * policy is cut into parts of 20 pages, read and joined, and the stamps must
 * match the sample's.
 *
 *   npm run dev, then: BASE_URL=http://localhost:3210 npm run eval:long
 *   Add --reuse to check the verdicts again without reading the policy again.
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { PDFDocument } from "pdf-lib";
import { runnerImport } from "vite";
import { checkClaim } from "../samples/check-claim.mjs";
import { printPdfs } from "../samples/print.mjs";
import { longPolicy } from "./long/policy.mjs";

const base = process.env.BASE_URL ?? "http://localhost:3000";
const root = path.resolve(import.meta.dirname, "..");
const output = path.join(import.meta.dirname, ".output", "long");
const saved = path.join(output, "policy.json");
const { joinParts, PART_PAGES } = (await runnerImport(path.join(root, "src/domain/parts.ts")))
  .module;
const sample = JSON.parse(await readFile(path.join(root, "src/data/sample-claim.json"), "utf8"));

async function call(init) {
  const body = await (await fetch(`${base}/api/documents`, init)).json();
  if (body.error) throw new Error(body.error.message);
  return body;
}

/** The browser does this in src/client/split-document.ts, which has its own test. */
async function split(bytes) {
  const source = await PDFDocument.load(bytes);
  const parts = [];
  for (let offset = 0; offset < source.getPageCount(); offset += PART_PAGES) {
    const part = await PDFDocument.create();
    const last = Math.min(offset + PART_PAGES, source.getPageCount());
    const indices = Array.from({ length: last - offset }, (_, index) => offset + index);
    for (const page of await part.copyPages(source, indices)) part.addPage(page);
    parts.push({ file: new Blob([await part.save()]), offset });
  }
  return parts;
}

async function readPart({ file, offset }) {
  const form = new FormData();
  form.set("kind", "policy");
  form.set("offset", String(offset));
  form.set("file", file);
  const { token } = await call({ method: "POST", body: form });
  for (;;) {
    await sleep(2000);
    const status = await call({ headers: { Authorization: `Bearer ${token}` } });
    if (status.status === "done") return status.document;
  }
}

async function readPolicy() {
  if (process.argv.includes("--reuse") && existsSync(saved)) {
    return JSON.parse(await readFile(saved, "utf8"));
  }
  await mkdir(output, { recursive: true });
  await printPdfs({ policy: longPolicy }, output);
  const parts = await split(await readFile(path.join(output, "policy.pdf")));
  console.log(`parts starting after pages ${parts.map(({ offset }) => offset).join(", ")}`);
  const { data } = joinParts(await Promise.all(parts.map(readPart)));
  await writeFile(saved, JSON.stringify(data, null, 2));
  return data;
}

const policy = await readPolicy();
const pages = Math.max(...policy.passages.map(({ anchor }) => anchor.page));
console.log(`${policy.passages.length} passages on ${pages} pages`);

const startedAt = Date.now();
const findings = await checkClaim(base, { ...sample.claim, policy });
await writeFile(path.join(output, "findings.json"), JSON.stringify(findings, null, 2));
console.log(`checked in ${((Date.now() - startedAt) / 1000).toFixed(0)} s`);

let passed = 0;
for (const [index, wanted] of sample.findings.entries()) {
  const got = findings[index];
  const { description } = sample.claim.letter.deductions[index];
  const isRight = got?.stamp === wanted.stamp && got?.contestable === wanted.contestable;
  if (isRight) passed += 1;
  const quoted = got?.quotes.map(({ passage }) => passage.anchor.page).join(", ");
  console.log(
    isRight ? "ok  " : "FAIL",
    description,
    `${got?.stamp} (pages ${quoted || "none"})`,
    isRight ? "" : `wanted ${wanted.stamp}`,
  );
}
console.log(`${passed} of ${sample.findings.length} stamps as in the sample`);
process.exitCode = passed === sample.findings.length ? 0 : 1;
