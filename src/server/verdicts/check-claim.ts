import "server-only";
import type { Claim } from "@/domain/claim";
import { type Evidence, type Finding, judge } from "@/domain/verdict";
import { linkToBill } from "./link";
import { checkWording } from "./wording";

/** Gathers evidence for every deduction, then lets the domain rules decide. */
export async function checkClaim(claim: Claim): Promise<Finding[]> {
  const links = await linkToBill(claim);
  const evidence = await Promise.all(
    claim.letter.deductions.map(async (deduction): Promise<[string, Evidence]> => {
      const link = links.get(deduction.id) ?? { kind: "other" as const, billLines: [] };
      return [deduction.id, { ...link, ...(await checkWording(claim, deduction, link)) }];
    }),
  );
  return judge(claim, new Map(evidence));
}
