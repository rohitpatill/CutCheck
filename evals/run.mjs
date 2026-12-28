/**
 * Runs a claim through a live server and compares every figure and stamp with
 * answers fixed in advance.
 *
 *   npm run dev, then: npm run eval -- dengue
 *   Add --reuse to check the verdicts again without reading the PDFs again.
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { checkClaim } from "../samples/check-claim.mjs";
import { printPdfs } from "../samples/print.mjs";

const name = process.argv[2];
if (!name) throw new Error("Name a claim, for example: npm run eval -- dengue");
const base = process.env.BASE_URL ?? "http://localhost:3000";
const folder = path.join(import.meta.dirname, name);
const output = path.join(import.meta.dirname, ".output", name);
// Reading PDFs is the costly step, so saved readings can be used again.
const reuse = process.argv.includes("--reuse");
const load = (file) => import(pathToFileURL(path.join(folder, file)).href);
const expected = await load("claim.mjs");
const { letter, bill, policy } = await load("documents.mjs");

async function call(url, init, attempts = 1) {
  const response = await fetch(url, init).catch((error) => {
    if (attempts <= 1) throw error;
    return null;
  });
  if (!response) return call(url, init, attempts - 1);
  const body = await response.json();
  if (body.error) throw new Error(body.error.message);
  return body;
}

async function read(kind) {
  const saved = path.join(output, `${kind}.json`);
  if (reuse && existsSync(saved)) return JSON.parse(await readFile(saved, "utf8"));

  const form = new FormData();
  form.set("kind", kind);
  form.set("file", new Blob([await readFile(path.join(output, `${kind}.pdf`))]));
  const { token } = await call(`${base}/api/documents`, { method: "POST", body: form });
  for (;;) {
    await sleep(1500);
    const headers = { Authorization: `Bearer ${token}` };
    const status = await call(`${base}/api/documents`, { headers }, 4);
    if (status.status === "done") {
      await writeFile(saved, JSON.stringify(status.document.data, null, 2));
      return status.document.data;
    }
  }
}

await mkdir(output, { recursive: true });
await printPdfs({ letter, bill, policy }, output);
const kinds = ["letter", "bill", "policy"];
const claim = Object.fromEntries(
  await Promise.all(kinds.map(async (kind) => [kind, await read(kind)])),
);
const findings = await checkClaim(base, claim);
await writeFile(path.join(output, "findings.json"), JSON.stringify(findings, null, 2));

let passed = 0;
let total = 0;
function check(label, actual, wanted) {
  total += 1;
  const isRight = JSON.stringify(actual) === JSON.stringify(wanted);
  if (isRight) passed += 1;
  console.log(
    isRight ? "ok  " : "FAIL",
    label,
    isRight ? "" : `got ${JSON.stringify(actual)}, wanted ${JSON.stringify(wanted)}`,
  );
}
const paise = (rupees) => rupees * 100;

check("claimed", claim.letter.claimed, paise(expected.billTotal));
check("deducted", claim.letter.totalDeducted, paise(expected.deductedTotal));
check("paid", claim.letter.paid, paise(expected.paidTotal));
check("bill total", claim.bill.total, paise(expected.billTotal));
check(
  "bill lines",
  claim.bill.lines.map((line) => line.amount),
  expected.ledger.map(([, , gross, less]) => paise(gross - less)),
);
expected.deductions.forEach(([description, , amount, , clause, stamp, contestable], index) => {
  const deduction = claim.letter.deductions[index];
  const finding = findings[index];
  check(`${description}: amount`, deduction?.amount, paise(amount));
  check(`${description}: clause`, deduction?.citedClause?.match(/[\d.]+$/)?.[0] ?? "", clause);
  check(
    `${description}: ${finding?.reason.code}`,
    [finding?.stamp, finding?.contestable],
    [stamp, paise(contestable)],
  );
});
console.log(`${passed} of ${total} checks passed`);

// The figure that matters to a person: was each stamp right, and how would a
// tool that questions every deduction have done on the same claim?
const CONTESTED = ["contradicted", "unexplained"];
const wanted = expected.deductions.map(([, , , , , stamp]) => stamp);
const got = findings.map((finding) => finding?.stamp);
const count = (test) => wanted.filter((stamp, index) => test(stamp, got[index])).length;
console.log(
  `stamps right: ${count((stamp, given) => stamp === given)} of ${wanted.length};`,
  `insurer wrongly accused: ${count((stamp, given) => stamp === "backed" && CONTESTED.includes(given))};`,
  `"question everything" would be right on ${count((stamp) => CONTESTED.includes(stamp))}`,
);
process.exitCode = passed === total ? 0 : 1;
