/** Checks a claim against a running server and returns its findings in the letter's order. */
export async function checkClaim(base, claim) {
  const response = await fetch(`${base}/api/verdicts`, {
    method: "POST",
    body: JSON.stringify(claim),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`verdicts: ${JSON.parse(text).error.message}`);
  const lines = text
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));
  const end = lines.at(-1);
  if (!end.done || end.failed > 0) throw new Error(`verdicts: ${end.failed ?? "some"} not checked`);
  const findings = lines.flatMap((line) => line.findings ?? []);
  return claim.letter.deductions.map(({ id }) =>
    findings.find(({ deductionId }) => deductionId === id),
  );
}
