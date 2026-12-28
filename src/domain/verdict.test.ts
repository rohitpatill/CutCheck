import { describe, expect, it } from "vitest";
import type { BillLine, Claim, Deduction, PolicyPassage } from "./claim";
import { fromRupees, ZERO } from "./money";
import { findClause, verifyQuote } from "./quote";
import { type Evidence, judge, judgeSoFar, rank, summarise } from "./verdict";

const passage = (id: string, text: string): PolicyPassage => ({
  id,
  text,
  anchor: { document: "policy", page: 2, box: [0, 0, 1, 1], precision: "exact" },
});
const clause = passage("p2-1", "3.1 Room Rent limit We will pay Room Rent up to the limit.");
const quotes = [{ passage: clause, text: "We will pay Room Rent up to the limit." }];

const line = (id: string, amount: number, quantity = 1): BillLine => ({
  id,
  section: null,
  description: id,
  quantity,
  rate: fromRupees(amount / quantity),
  amount: fromRupees(amount),
  anchor: null,
});
const deduction = (id: string, amount: number, citedClause: string | null = "3.1"): Deduction => ({
  id,
  description: id,
  amount: fromRupees(amount),
  reason: null,
  citedClause,
  anchor: null,
});

function claim(deductions: Deduction[], claimed = 100_000): Claim {
  return {
    letter: {
      insurer: null,
      claimNumber: null,
      policyNumber: null,
      patient: null,
      letterDate: null,
      documentsReceivedDate: null,
      claimed: fromRupees(claimed),
      totalDeducted: null,
      paid: null,
      deductions,
    },
    bill: {
      hospital: null,
      billNumber: null,
      patient: null,
      admissionDate: null,
      dischargeDate: null,
      total: null,
      lines: [],
    },
    policy: {
      passages: [clause],
      schedule: {
        insurer: null,
        product: null,
        policyNumber: null,
        sumInsured: null,
        roomRentLimitPerDay: fromRupees(5000),
        copayPercent: 10,
        copayCondition: null,
        firstInceptionDate: null,
      },
    },
  };
}

const evidence = (overrides: Partial<Evidence>): Evidence => ({
  kind: "exclusion",
  billLines: [],
  quotes,
  stance: "permits",
  ...overrides,
});
const room = evidence({ kind: "room_rent", billLines: [line("room", 32_000, 4)] });

describe("judge", () => {
  it("backs a room rent cut that matches the policy limit", () => {
    const [finding] = judge(claim([deduction("room", 12_000)]), new Map([["room", room]]));
    expect(finding).toMatchObject({ stamp: "backed", contestable: ZERO });
    expect(finding?.reason).toEqual({
      code: "room-rent-matches-limit",
      limit: fromRupees(5000),
      rate: fromRupees(8000),
      days: 4,
    });
  });

  it("contests only the excess when too much was cut", () => {
    const [finding] = judge(claim([deduction("room", 15_000)]), new Map([["room", room]]));
    expect(finding).toMatchObject({ stamp: "contradicted", contestable: fromRupees(3000) });
  });

  it("applies the room ratio to the linked bill lines", () => {
    const fees = evidence({ kind: "proportionate", billLines: [line("fees", 137_000)] });
    const both = new Map([
      ["room", room],
      ["fees", fees],
    ]);
    const deductions = [deduction("room", 12_000), deduction("fees", 51_375)];
    expect(judge(claim(deductions), both)[1]).toMatchObject({
      stamp: "backed",
      reason: { code: "proportion-matches", percent: 37.5 },
    });
    deductions[1] = deduction("fees", 60_000);
    // The linked lines may be wrong, so a mismatch is not called a contradiction.
    expect(judge(claim(deductions), both)[1]).toMatchObject({
      stamp: "unclear",
      reason: { code: "proportion-differs", expected: fromRupees(51_375) },
      contestable: ZERO,
    });
  });

  it("contests a proportionate cut on charges the wording leaves out", () => {
    const implants = evidence({ kind: "proportionate", stance: "forbids" });
    const [finding] = judge(claim([deduction("i", 34_500)]), new Map([["i", implants]]));
    expect(finding).toMatchObject({
      stamp: "contradicted",
      reason: { code: "proportion-not-allowed-here" },
      contestable: fromRupees(34_500),
    });
  });

  it("does not call anything contradicted without a verified quote", () => {
    const bare = evidence({ stance: "forbids", quotes: [] });
    expect(judge(claim([deduction("x", 100)]), new Map([["x", bare]]))[0]?.stamp).toBe("unclear");
  });

  it("marks a cut with no clause as unexplained even when a clause might fit", () => {
    const [finding] = judge(claim([deduction("x", 9850, null)]), new Map([["x", evidence({})]]));
    expect(finding).toMatchObject({
      stamp: "unexplained",
      reason: { code: "no-clause-given" },
      contestable: fromRupees(9850),
    });
  });

  it("asks for the rate comparison behind a reasonable-and-customary cut", () => {
    const cut = evidence({ kind: "reasonable_customary" });
    expect(judge(claim([deduction("x", 15_000)]), new Map([["x", cut]]))[0]?.reason.code).toBe(
      "no-rate-comparison",
    );
  });

  it.each([
    ["depends", "condition-not-in-documents"],
    [null, "wording-uncertain"],
    ["silent", "wording-uncertain"],
  ] as const)("says it cannot tell when the stance is %s", (stance, code) => {
    const [finding] = judge(
      claim([deduction("x", 17_500)]),
      new Map([["x", evidence({ kind: "copay", stance })]]),
    );
    expect(finding).toMatchObject({ stamp: "unclear", reason: { code }, contestable: ZERO });
  });

  it("applies co-payment after the other deductions", () => {
    const copay = evidence({ kind: "copay" });
    const deductions = [deduction("x", 40_000), deduction("copay", 6000)];
    const [, finding] = judge(claim(deductions), new Map([["copay", copay]]));
    expect(finding).toMatchObject({
      stamp: "backed",
      reason: { code: "copay-matches", percent: 10, base: fromRupees(60_000) },
    });
  });

  it("stamps a deduction as unclear when no evidence came back for it", () => {
    expect(judge(claim([deduction("x", 100)]), new Map())[0]?.stamp).toBe("unclear");
  });
});

describe("room rent billed one line a day", () => {
  const daily = (count: number) =>
    evidence({
      kind: "room_rent",
      billLines: Array.from({ length: count }, (_, day) => ({
        ...line(`day ${day}`, 6500),
        quantity: null,
        rate: null,
      })),
    });
  const stay = (deducted: number) => {
    const input = claim([deduction("room", deducted)]);
    input.bill.admissionDate = "2026-09-03";
    input.bill.dischargeDate = "2026-09-05";
    return input;
  };

  it("counts the lines as days when they fit the dates of the stay", () => {
    const [finding] = judge(stay(6000), new Map([["room", daily(3)]]));
    expect(finding).toMatchObject({
      stamp: "contradicted",
      reason: { code: "room-rent-over-deducted", allowed: fromRupees(4500) },
      contestable: fromRupees(1500),
    });
  });

  it("does not read a lump sum as the rate for one day", () => {
    const [finding] = judge(stay(1500), new Map([["room", daily(1)]]));
    expect(finding).toMatchObject({ stamp: "unclear", reason: { code: "figures-missing" } });
  });
});

describe("limits on one item", () => {
  const ambulance = evidence({
    kind: "sublimit",
    billLines: [line("ambulance", 3500)],
    quotes: [{ passage: clause, text: "We pay up to Rs. 2,000 for a road ambulance." }],
  });

  it("backs a cut that brings the charge down to the limit in the quote", () => {
    const [finding] = judge(claim([deduction("x", 1500)]), new Map([["x", ambulance]]));
    expect(finding).toMatchObject({
      stamp: "backed",
      reason: { code: "limit-matches", limit: fromRupees(2000), billed: fromRupees(3500) },
    });
  });

  it("does not vouch for a cut that leaves a different amount", () => {
    const [finding] = judge(claim([deduction("x", 2500)]), new Map([["x", ambulance]]));
    expect(finding).toMatchObject({ stamp: "unclear", reason: { code: "limit-differs" } });
  });

  it("trusts the letter's own figure for the bill over the lines a model linked", () => {
    const cut = { ...deduction("x", 22_000), billed: fromRupees(62_000) };
    const cataract = evidence({
      kind: "sublimit",
      billLines: [line("surgery", 38_000), line("lens", 18_000), line("kit", 10_900)],
      quotes: [{ passage: clause, text: "We pay up to Rs. 40,000 for each eye." }],
    });
    const [finding] = judge(claim([cut]), new Map([["x", cataract]]));
    expect(finding).toMatchObject({ stamp: "backed", reason: { code: "limit-matches" } });
  });

  it("holds the insurer to its own figure when it cut more than the limit leaves", () => {
    const cut = { ...deduction("x", 2200), billed: fromRupees(3500) };
    const [finding] = judge(claim([cut]), new Map([["x", ambulance]]));
    expect(finding).toMatchObject({
      stamp: "contradicted",
      reason: { code: "limit-over-deducted", allowed: fromRupees(1500) },
      contestable: fromRupees(700),
    });
  });

  it("accuses no one when the wording holds more than one figure", () => {
    const cut = { ...deduction("x", 2200), billed: fromRupees(3500) };
    const two = evidence({
      kind: "sublimit",
      billLines: [line("ambulance", 3500)],
      quotes: [{ passage: clause, text: "Up to Rs. 2,000 by road and Rs. 5,000 by air." }],
    });
    const [finding] = judge(claim([cut]), new Map([["x", two]]));
    expect(finding).toMatchObject({ stamp: "unclear", reason: { code: "limit-differs" } });
  });
});

describe("judgeSoFar", () => {
  it("holds a proportionate cut back until the room charge is known", () => {
    const input = claim([deduction("room", 12_000), deduction("fees", 51_375)]);
    const fees = evidence({ kind: "proportionate", billLines: [line("fees", 137_000)] });
    const ids = (found: ReturnType<typeof judge>) => found.map(({ deductionId }) => deductionId);

    expect(ids(judgeSoFar(input, new Map([["fees", fees]]), false))).toEqual([]);
    const both = new Map([
      ["fees", fees],
      ["room", room],
    ]);
    expect(ids(judgeSoFar(input, both, false))).toEqual(["room", "fees"]);
    // Nothing more is coming, so it says that a figure is missing.
    expect(judgeSoFar(input, new Map([["fees", fees]]), true)).toMatchObject([
      { deductionId: "fees", stamp: "unclear" },
    ]);
  });
});

describe("rank", () => {
  it("puts contradicted cuts first and larger ones before smaller", () => {
    const deductions = [deduction("a", 900), deduction("b", 10), deduction("c", 20)];
    const findings = judge(
      claim(deductions),
      new Map([
        ["a", evidence({})],
        ["b", evidence({ stance: "forbids" })],
        ["c", evidence({ stance: "forbids" })],
      ]),
    );
    expect(rank(deductions, findings).map(({ id }) => id)).toEqual(["c", "b", "a"]);
  });
});

describe("summarise", () => {
  it("adds up what can be asked for and warns about a standing co-payment", () => {
    const input = claim([deduction("a", 1000), deduction("b", 500, null), deduction("c", 100)]);
    const findings = judge(
      input,
      new Map([
        ["a", evidence({ stance: "forbids" })],
        ["b", evidence({})],
        ["c", evidence({ kind: "copay", stance: "depends" })],
      ]),
    );
    expect(summarise(input, findings)).toEqual({
      contradicted: fromRupees(1000),
      unexplained: fromRupees(500),
      contestable: fromRupees(1500),
      copayPercent: 10,
    });
  });
});

describe("quotes", () => {
  const passages = [clause, passage("p3-1", "13.1 Other “terms” apply — always.")];

  it("accepts the policy's words despite spacing, case and quote marks", () => {
    expect(verifyQuote(passages, "p2-1", "we will  pay ROOM rent up to")?.passage).toBe(clause);
    expect(verifyQuote(passages, "p3-1", 'Other "terms" apply - always.')).not.toBeNull();
  });

  it("finds the right passage when the wrong one was named", () => {
    expect(verifyQuote(passages, "p3-1", "We will pay Room Rent up to")?.passage).toBe(clause);
  });

  it("rejects invented or trivially short quotes", () => {
    expect(verifyQuote(passages, "p2-1", "We will never pay Room Rent")).toBeNull();
    expect(verifyQuote(passages, "p2-1", "We will")).toBeNull();
  });

  it("matches a clause number exactly", () => {
    expect(findClause(passages, "3.1")).toBe(clause);
    expect(findClause(passages, "Clause 3.1(a)")).toBe(clause);
    expect(findClause(passages, "3")).toBeNull();
    expect(findClause(passages, "policy terms")).toBeNull();
  });
});
