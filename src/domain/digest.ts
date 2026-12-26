import type { Claim, Deduction, IsoDate, PolicySchedule } from "./claim";
import type { Paise } from "./money";
import {
  type DeductionKind,
  type Finding,
  rank,
  type Reason,
  type Stamp,
  type Summary,
  summarise,
} from "./verdict";

/** One checked deduction with everything the screen shows about it. */
export interface Cut {
  id: string;
  description: string;
  amount: Paise;
  statedReason: string | null;
  citedClause: string | null;
  kind: DeductionKind;
  stamp: Stamp;
  reason: Reason;
  quotes: { page: number; text: string }[];
  charges: { description: string; amount: Paise }[];
}

/**
 * A checked claim without its page positions and unused policy text. Voice
 * works from this alone, so it cannot say anything the screen does not show.
 */
export interface Digest {
  claimed: Paise | null;
  deducted: Paise | null;
  paid: Paise | null;
  documentsReceivedDate: IsoDate | null;
  letterDate: IsoDate | null;
  schedule: Pick<
    PolicySchedule,
    "sumInsured" | "roomRentLimitPerDay" | "copayPercent" | "copayCondition"
  >;
  summary: Summary;
  /** In the order shown on screen. */
  cuts: Cut[];
}

export function toCut(deduction: Deduction, finding: Finding): Cut {
  return {
    id: deduction.id,
    description: deduction.description,
    amount: deduction.amount,
    statedReason: deduction.reason,
    citedClause: deduction.citedClause,
    kind: finding.kind,
    stamp: finding.stamp,
    reason: finding.reason,
    quotes: finding.quotes.map(({ passage, text }) => ({ page: passage.anchor.page, text })),
    charges: finding.billLines.map(({ description, amount }) => ({ description, amount })),
  };
}

export function toDigest(claim: Claim, findings: readonly Finding[]): Digest {
  const { letter, policy } = claim;
  const { sumInsured, roomRentLimitPerDay, copayPercent, copayCondition } = policy.schedule;
  return {
    claimed: letter.claimed,
    deducted: letter.totalDeducted,
    paid: letter.paid,
    documentsReceivedDate: letter.documentsReceivedDate,
    letterDate: letter.letterDate,
    schedule: { sumInsured, roomRentLimitPerDay, copayPercent, copayCondition },
    summary: summarise(claim, findings),
    cuts: rank(letter.deductions, findings).flatMap((deduction) => {
      const finding = findings.find(({ deductionId }) => deductionId === deduction.id);
      return finding ? [toCut(deduction, finding)] : [];
    }),
  };
}
