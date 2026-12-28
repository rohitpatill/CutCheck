import type { BillLine, Claim, Deduction, PolicyPassage } from "./claim";
import { type Paise, rupeeAmounts, subtract, sum, ZERO } from "./money";

export const DEDUCTION_KINDS = [
  "room_rent",
  "proportionate",
  "copay",
  "sublimit",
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
  | { code: "limit-matches"; limit: Paise; billed: Paise }
  | { code: "limit-over-deducted"; limit: Paise; billed: Paise; allowed: Paise }
  | { code: "limit-differs" }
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

const unclear = (
  code: "figures-missing" | "wording-uncertain" | "condition-not-in-documents" | "limit-differs",
) => ({ stamp: "unclear", reason: { code }, contestable: ZERO }) satisfies Outcome;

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

/** Whether a number of billed days fits the stay. Hospitals count the last day or not. */
function fitsStay({ bill }: Claim, days: number): boolean {
  if (!bill.admissionDate || !bill.dischargeDate) return false;
  const nights = (Date.parse(bill.dischargeDate) - Date.parse(bill.admissionDate)) / 86_400_000;
  return days === Math.max(nights, 1) || days === nights + 1;
}

/** The room charge above the policy's daily limit, or null if it cannot be worked out. */
function roomExcess(claim: Claim, evidence: readonly Evidence[]) {
  const limit = claim.policy.schedule.roomRentLimitPerDay;
  const lines = evidence.find(({ kind }) => kind === "room_rent")?.billLines ?? [];
  if (limit === null || lines.length === 0) return null;

  // Some bills print one line a day with no quantity. The dates of the stay tell
  // that apart from a single lump sum for the whole room charge.
  const charges = lines.map((line) => ({
    rate: line.rate ?? line.amount,
    days: line.quantity ?? 1,
  }));
  const days = charges.reduce((total, charge) => total + charge.days, 0);
  const isInferred = lines.some((line) => line.quantity === null || line.rate === null);
  if (isInferred && !fitsStay(claim, days)) return null;

  const rate = charges[0]!.rate;
  if (rate <= limit || charges.some((charge) => charge.rate !== rate)) return null;
  return { limit, rate, days };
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
    case "sublimit": {
      const limits = [...new Set(quotes.flatMap(({ text }) => rupeeAmounts(text)))];
      const stated = deduction.billed ?? null;
      const linked = billLines.length > 0 ? sum(billLines.map((line) => line.amount)) : null;
      for (const billed of [stated, linked]) {
        const limit = limits.find(
          (candidate) => billed !== null && Math.abs(billed - candidate - amount) <= ROUNDING,
        );
        if (billed !== null && limit !== undefined) {
          return {
            stamp: "backed",
            reason: { code: "limit-matches", limit, billed },
            contestable: ZERO,
          };
        }
      }
      // Only the insurer's own figure for the bill and a single limit in the wording
      // leave no room for a mistake of ours, so only then is the insurer held to them.
      const [limit] = limits;
      if (stated === null || limit === undefined || limits.length > 1 || stated <= limit) {
        return unclear("limit-differs");
      }
      const allowed = subtract(stated, limit);
      return against(amount, allowed, { code: "limit-matches", limit, billed: stated }, () => ({
        code: "limit-over-deducted",
        limit,
        billed: stated,
        allowed,
      }));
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

/**
 * Findings for the deductions whose evidence has arrived. A proportionate cut
 * needs the room charge as well, so it waits until that is known.
 */
export function judgeSoFar(
  claim: Claim,
  evidence: ReadonlyMap<string, Evidence>,
  isComplete: boolean,
): Finding[] {
  return judge(claim, evidence).filter(
    ({ deductionId, kind, reason }) =>
      evidence.has(deductionId) &&
      (isComplete || !(kind === "proportionate" && reason.code === "figures-missing")),
  );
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
