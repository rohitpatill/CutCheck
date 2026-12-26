import { describe, expect, it } from "vitest";
import { sampleClaim, sampleFindings } from "@/data/sample";
import { toDigest } from "@/domain/digest";
import { strayNumbers } from "@/domain/numbers";
import { exampleTurns } from "./examples";
import { toFacts } from "./facts";

describe("exampleTurns", () => {
  const digest = toDigest(sampleClaim, sampleFindings);
  const turns = exampleTurns(digest);

  it("explains one cut of each stamp and shows how to decline", () => {
    expect(turns.flatMap(({ reply }) => reply.cut_ids)).toHaveLength(4);
    expect(turns.at(-1)?.reply.can_answer).toBe(false);
  });

  it("would pass the tests that answers have to pass", () => {
    const facts = JSON.stringify(toFacts(digest));
    for (const { reply } of turns) {
      expect(strayNumbers(reply.answer, facts)).toEqual([]);
      expect(reply.answer).not.toContain("deduction-");
    }
  });
});
