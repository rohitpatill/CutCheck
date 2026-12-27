import { describe, expect, it } from "vitest";
import type { PolicyPassage } from "./claim";
import { relevantPassages } from "./retrieve";

const passage = (id: string, text: string, page = 10): PolicyPassage => ({
  id,
  text,
  anchor: { document: "policy", page, box: [0, 0, 1, 1], precision: "exact" },
});

const filler = Array.from({ length: 300 }, (_, index) =>
  passage(
    `f${index}`,
    `${7 + (index % 9)}.${index} The Company will not be liable for any claim arising from hazardous sports, war, nuclear perils or breach of law, as set out in the general conditions of this Policy.`,
    5 + Math.floor(index / 8),
  ),
);
const schedule = passage("s1", "Room Rent limit", 1);
const amount = passage("s2", "₹5,000 per day", 1);
const definition = passage(
  "d1",
  "1.1 Associated Medical Expenses means nursing charges, operation theatre charges and fees of the surgeon. It does not include the cost of pharmacy, implants or diagnostics.",
  4,
);
const clause = passage(
  "c1",
  "3.2 Proportionate deduction If the Insured Person occupies a room above the limit, we will pay the Associated Medical Expenses in the same proportion.",
  22,
);
const copay = passage(
  "c2",
  "3.4 Co-payment of 10% applies to each claim if the Insured Person is aged 61 or above.",
  23,
);
const long = [
  schedule,
  amount,
  definition,
  ...filler.slice(0, 150),
  clause,
  copay,
  ...filler.slice(150),
];

describe("relevantPassages", () => {
  it("sends a short policy whole", () => {
    const short = [schedule, definition, clause];
    expect(relevantPassages(short, { texts: ["Implants"], citedClause: null })).toEqual(short);
  });

  it("finds the cited clause, the definition it leans on and the schedule in a long policy", () => {
    const found = relevantPassages(long, {
      texts: ["Implants", "Proportionate deduction at 37.5% due to higher room category"],
      citedClause: "3.2",
    });
    expect(found.map(({ id }) => id)).toEqual(expect.arrayContaining(["s1", "s2", "d1", "c1"]));
    expect(found.length).toBeLessThan(40);
  });

  it("keeps a schedule label with its value", () => {
    const found = relevantPassages(long, { texts: ["Surgeon fee"], citedClause: null });
    expect(found.slice(0, 2).map(({ id }) => id)).toEqual(["s1", "s2"]);
  });

  it("finds the clause by its words when the insurer cited none", () => {
    const found = relevantPassages(long, {
      texts: ["Co-payment at 10% of admissible amount"],
      citedClause: null,
    });
    expect(found.map(({ id }) => id)).toContain("c2");
  });

  it("keeps the order of the policy", () => {
    const found = relevantPassages(long, { texts: ["room rent"], citedClause: "3.2" });
    const pages = found.map(({ anchor }) => anchor.page);
    expect(pages).toEqual([...pages].sort((a, b) => a - b));
  });
});
