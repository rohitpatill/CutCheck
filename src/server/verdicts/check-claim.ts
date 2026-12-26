import "server-only";
import type { Claim } from "@/domain/claim";
import { type Evidence, type Finding, judgeSoFar } from "@/domain/verdict";
import { linkToBill } from "./link";
import { checkWording } from "./wording";

/** `failed` counts deductions that could not be checked, which is not a finding. */
export type Progress = { findings: Finding[] } | { done: true; failed: number };

/**
 * Checks every deduction side by side and reports findings as they settle, so
 * one slow answer does not hold up the others.
 */
export async function checkClaim(
  claim: Claim,
  report: (progress: Progress) => void,
): Promise<void> {
  const evidence = new Map<string, Evidence>();
  const reported = new Set<string>();
  let failed = 0;
  let waiting = claim.letter.deductions.length;

  function reportSettled() {
    const findings = judgeSoFar(claim, evidence, waiting === 0).filter(
      ({ deductionId }) => !reported.has(deductionId),
    );
    findings.forEach(({ deductionId }) => reported.add(deductionId));
    if (findings.length > 0) report({ findings });
  }

  await Promise.all(
    claim.letter.deductions.map(async (deduction) => {
      try {
        const link = await linkToBill(deduction, claim.bill);
        const wording = await checkWording(claim, deduction, link);
        evidence.set(deduction.id, { ...link, ...wording });
      } catch (error) {
        failed += 1;
        console.error("deduction_failed", { name: error instanceof Error ? error.name : "?" });
      }
      waiting -= 1;
      reportSettled();
    }),
  );
  report({ done: true, failed });
}
