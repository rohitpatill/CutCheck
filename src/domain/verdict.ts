import type { BillLine, Claim, Deduction, PolicyPassage } from "./claim";
import { type Paise, subtract, sum, ZERO } from "./money";

export const DEDUCTION_KINDS = [
  "room_rent",
  "proportionate",
  "copay",
  "reasonable_customary",
  "exclusion",
  "other",
] as const;
export type DeductionKind = (typeof DEDUCTION_KINDS)[number];

/** What the policy wording says about a deduction. */
export const STANCES = ["permits", "forbids", "depends", "silent"] as const;
export type Stance = (typeof STANCES)[number];

export type Stamp = "backed" | "contradicted" | "unexplained" | "unclear";

/**
 * Why a stamp was given, as a code with values rather than a sentence, so that
 * the interface can say it in any language.
 */
export type Reason =
  | { code: "room-rent-matches-limit"; limit: Paise; rate: Paise; days: number }
  | { code: "room-rent-over-deducted"; allowed: Paise }
  | { code: "proportion-matches"; percent: number; base: Paise }
  | { code: "proportion-differs"; expected: Paise }
  | { code: "proportion-not-allowed-here" }
  | { code: "copay-matches"; percent: number; base: Paise }
  | { code: "copay-over-deducted"; allowed: Paise }
  | { code: "condition-not-in-documents" }
  | { code: "clause-permits" }
  | { code: "clause-forbids" }
  | { code: "no-clause-given" }
  | { code: "no-rate-comparison" }
  | { code: "figures-missing" }
  | { code: "wording-uncertain" };

/** Text copied word for word from the policy, checked against the parsed page. */
export interface Quote {
  passage: PolicyPassage;
  text: string;
}

export interface Finding {
  deductionId: string;
  kind: DeductionKind;
  stamp: Stamp;
  reason: Reason;
  /** The part of the deduction the user can ask the insurer to pay or justify. */
  contestable: Paise;
  quotes: Quote[];
  billLines: BillLine[];
}

/** What the models reported about one deduction, after its quotes were checked. */
export interface Evidence {
  kind: DeductionKind;
  billLines: BillLine[];
  quotes: Quote[];
  /** Null when the two models disagree or neither is sure. */
  stance: Stance | null;
}

type Outcome = Pick<Finding, "stamp" | "reason" | "contestable">;

const unclear = (code: "figures-missing" | "wording-uncertain" | "condition-not-in-documents") =>
  ({ stamp: "unclear", reason: { code }, contestable: ZERO }) satisfies Outcome;

/** Allows for insurers rounding a line to the nearest rupee. */
const ROUNDING = 100;

/** Compares a deduction with the most the policy's own figures allow. */
function against(
  amount: Paise,
  allowed: Paise,
  matches: Reason,
  over: (allowed: Paise) => Reason,
): Outcome {
  if (amount <= allowed + ROUNDING) return { stamp: "backed", reason: matches, contestable: ZERO };
  return {
    stamp: "contradicted",
    reason: over(allowed),
    contestable: subtract(amount, allowed),
  };
}

const share = (base: Paise, part: number, whole: number) =>
  Math.round((base * part) / whole) as Paise;

/** The room charge, as a rate above the policy's limit. */
function roomExcess(claim: Claim, evidence: readonly Evidence[]) {
  const limit = claim.policy.schedule.roomRentLimitPerDay;
  const line = evidence.find(({ kind }) => kind === "room_rent")?.billLines[0];
  if (limit === null || !line?.rate || !line.quantity) return null;
  if (line.rate <= limit) return null;
  return { limit, rate: line.rate, days: line.quantity };
}

function decide(
  claim: Claim,
  deduction: Deduction,
  evidence: Evidence,
  all: readonly Evidence[],
): Outcome {
  const { kind, stance, quotes, billLines } = evidence;
  const { amount } = deduction;

  if (stance === "forbids" && quotes.length > 0) {
    return {
      stamp: "contradicted",
      reason: { code: kind === "proportionate" ? "proportion-not-allowed-here" : "clause-forbids" },
      contestable: amount,
    };
  }
  if (kind === "reasonable_customary") {
    // The insurer has to show the going rate. A letter cannot be checked without it.
    return { stamp: "unexplained", reason: { code: "no-rate-comparison" }, contestable: amount };
  }
  if (deduction.citedClause === null) {
    return { stamp: "unexplained", reason: { code: "no-clause-given" }, contestable: amount };
  }
  if (stance === "depends") return unclear("condition-not-in-documents");
  if (stance !== "permits" || quotes.length === 0) return unclear("wording-uncertain");

  // The wording allows this kind of deduction. What is left is the arithmetic.
  switch (kind) {
    case "room_rent": {
      const room = roomExcess(claim, all);
      if (!room) return unclear("figures-missing");
      return against(
        amount,
        Math.round((room.rate - room.limit) * room.days) as Paise,
        { code: "room-rent-matches-limit", ...room },
        (allowed) => ({ code: "room-rent-over-deducted", allowed }),
      );
    }
    case "proportionate": {
      const room = roomExcess(claim, all);
      if (!room || billLines.length === 0) return unclear("figures-missing");
      const base = sum(billLines.map((line) => line.amount));
      const excess = room.rate - room.limit;
      const expected = share(base, excess, room.rate);
      // The base depends on which bill lines a model linked. An exact match proves
      // the link; a mismatch could be ours, so it is not held against the insurer.
      return Math.abs(amount - expected) <= ROUNDING
        ? {
            stamp: "backed",
            reason: { code: "proportion-matches", percent: (excess / room.rate) * 100, base },
            contestable: ZERO,
          }
        : { stamp: "unclear", reason: { code: "proportion-differs", expected }, contestable: ZERO };
    }
    case "copay": {
      const percent = claim.policy.schedule.copayPercent;
      if (percent === null || claim.letter.claimed === null) return unclear("figures-missing");
      const others = sum(
        claim.letter.deductions.filter(({ id }) => id !== deduction.id).map((d) => d.amount),
      );
      const base = subtract(claim.letter.claimed, others);
      return against(
        amount,
        share(base, percent, 100),
        { code: "copay-matches", percent, base },
        (allowed) => ({ code: "copay-over-deducted", allowed }),
      );
    }
    default:
      return { stamp: "backed", reason: { code: "clause-permits" }, contestable: ZERO };
  }
}

/** Stamps every deduction. Pure: the same evidence always gives the same findings. */
export function judge(claim: Claim, evidence: ReadonlyMap<string, Evidence>): Finding[] {
  const all = [...evidence.values()];
  return claim.letter.deductions.map((deduction) => {
    const own: Evidence = evidence.get(deduction.id) ?? {
      kind: "other",
      billLines: [],
      quotes: [],
      stance: null,
    };
    return {
      deductionId: deduction.id,
      kind: own.kind,
      quotes: own.quotes,
      billLines: own.billLines,
      ...decide(claim, deduction, own, all),
    };
  });
}

/** Most useful to the user first. */
export const STAMP_ORDER: readonly Stamp[] = ["contradicted", "unexplained", "unclear", "backed"];

/** Puts the cuts the user can act on first, largest first within each stamp. */
export function rank(deductions: readonly Deduction[], findings: readonly Finding[]): Deduction[] {
  const position = new Map(
    findings.map(({ deductionId, stamp }) => [deductionId, STAMP_ORDER.indexOf(stamp)]),
  );
  const of = ({ id }: Deduction) => position.get(id) ?? STAMP_ORDER.length;
  return [...deductions].sort((a, b) => of(a) - of(b) || b.amount - a.amount);
}

export interface Summary {
  contradicted: Paise;
  unexplained: Paise;
  /** What the user can ask for: contradicted plus unexplained. */
  contestable: Paise;
  /** Set when a co-payment still stands, because it also applies to money recovered. */
  copayPercent: number | null;
}

export function summarise(claim: Claim, findings: readonly Finding[]): Summary {
  const total = (stamp: Stamp) =>
    sum(findings.filter((f) => f.stamp === stamp).map((f) => f.contestable));
  const copayStands = findings.some((f) => f.kind === "copay" && f.stamp !== "contradicted");
  return {
    contradicted: total("contradicted"),
    unexplained: total("unexplained"),
    contestable: sum(findings.map((f) => f.contestable)),
    copayPercent: copayStands ? claim.policy.schedule.copayPercent : null,
  };
}
