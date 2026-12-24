/**
 * Reads the sample documents through a running dev server and stores the live
 * result for the sample page. Fails if any figure differs from the ground truth.
 *
 *   npm run dev, then: npm run samples:record
 */
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { bill, billTotal, deductedTotal, deductions, paidTotal, stamps } from "./claim.mjs";

const base = process.env.BASE_URL ?? "http://localhost:3000";
const api = `${base}/api/documents`;
const root = path.resolve(import.meta.dirname, "..");

async function read(kind) {
  const form = new FormData();
  form.set("kind", kind);
  form.set("file", new Blob([await readFile(path.join(root, `public/samples/${kind}.pdf`))]));
  const started = await fetch(api, { method: "POST", body: form });
  const { token, error } = await started.json();
  if (!token) throw new Error(`${kind}: ${error?.message}`);

  for (let attempt = 0; attempt < 45; attempt += 1) {
    await sleep(2000);
    const response = await fetch(api, { headers: { Authorization: `Bearer ${token}` } });
    const body = await response.json();
    if (body.error) throw new Error(`${kind}: ${body.error.message}`);
    if (body.status === "done") return body.document.data;
  }
  throw new Error(`${kind}: timed out`);
}

const [letterData, billData, policyData] = await Promise.all(
  ["letter", "bill", "policy"].map(read),
);

const paise = (rupees) => rupees * 100;
assert.equal(letterData.claimed, paise(billTotal));
assert.equal(letterData.totalDeducted, paise(deductedTotal));
assert.equal(letterData.paid, paise(paidTotal));
assert.deepEqual(
  letterData.deductions.map(({ amount, citedClause }) => [amount, citedClause ?? ""]),
  deductions.map(([, amount, , clause]) => [paise(amount), clause]),
);
assert.deepEqual(
  billData.lines.map(({ description, amount }) => [description, amount]),
  bill.flatMap(([, lines]) =>
    lines.map(([what, quantity, rate]) => [what, paise(quantity * rate)]),
  ),
);

const claim = { letter: letterData, bill: billData, policy: policyData };
const checked = await fetch(`${base}/api/verdicts`, {
  method: "POST",
  body: JSON.stringify(claim),
});
const { findings, error } = await checked.json();
if (!findings) throw new Error(`verdicts: ${error?.message}`);
assert.deepEqual(
  findings.map(({ stamp }) => stamp),
  stamps,
);

const target = path.join(root, "src/data/sample-claim.json");
await writeFile(target, `${JSON.stringify({ claim, findings }, null, 2)}\n`);
console.log("Every figure and stamp matches the ground truth. Saved", path.relative(root, target));
