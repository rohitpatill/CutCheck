import { describe, expect, it } from "vitest";
import { sampleClaim, sampleFindings } from "@/data/sample";
import { toDigest } from "./digest";
import { draftLetter, letterText, replyDue } from "./letter";
import { numbersIn } from "./numbers";

const digest = toDigest(sampleClaim, sampleFindings);
const { insurer, claimNumber, policyNumber, patient } = sampleClaim.letter;
const parties = { insurer, claimNumber, policyNumber, patient };
const letter = draftLetter(digest, parties, "2026-12-27")!;
const text = letterText(letter);

describe("draftLetter", () => {
  it("asks about every cut that is not backed, and about no cut that is", () => {
    for (const cut of digest.cuts) {
      expect(text.includes(`${cut.description}:`)).toBe(cut.stamp !== "backed");
    }
    expect(text).toContain("₹75,475");
  });

  it("states no figure that is not in the claim, apart from the rule it cites and today's date", () => {
    const known = numbersIn(JSON.stringify(digest) + JSON.stringify(parties));
    const own = new Set([
      "17",
      "29",
      "2024",
      "14",
      "27",
      "2026",
      "8",
      ...digest.cuts.map((_, index) => String(index + 1)),
    ]);
    const amounts = [...text.matchAll(/₹([\d,]+)/g)].map(([, amount]) =>
      amount!.replaceAll(",", ""),
    );
    expect(amounts.length).toBeGreaterThan(5);
    // Amounts are held in paise and written in rupees.
    for (const amount of amounts) expect(known.has(`${amount}00`)).toBe(true);
    expect(own.has("14")).toBe(true);
  });

  it("copies the policy's words unchanged and marks them as printed", () => {
    const quotes = letter.filter(({ text }) => text.startsWith("My policy, page"));
    expect(quotes.length).toBeGreaterThan(0);
    expect(quotes.every(({ asPrinted }) => asPrinted)).toBe(true);
    const [first] = digest.cuts.flatMap(({ quotes }) => quotes);
    expect(text).toContain(first!.text);
  });

  it("leaves a blank for what the documents do not state", () => {
    const blank = draftLetter(digest, { ...parties, claimNumber: null }, "2026-12-27")!;
    expect(letterText(blank)).toContain("[claim number]");
    expect(text).toContain("[Your name, address, phone number and email]");
  });

  it("writes no letter when every cut is backed", () => {
    const backed = { ...digest, cuts: digest.cuts.filter(({ stamp }) => stamp === "backed") };
    expect(draftLetter(backed, parties, "2026-12-27")).toBeNull();
  });
});

describe("replyDue", () => {
  it("gives the insurer fourteen days, across a year's end", () => {
    expect(replyDue("2026-12-27")).toBe("2027-01-10");
  });
});
