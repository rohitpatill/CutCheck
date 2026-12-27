import { beforeEach, describe, expect, it, vi } from "vitest";
import recorded from "@/data/recorded-letters.json";
import { sampleClaim, sampleFindings } from "@/data/sample";
import { toDigest } from "@/domain/digest";
import { draftLetter } from "@/domain/letter";
import { type Locale, LOCALES } from "@/i18n/locales";
import { letterId, translateLetter } from "./translate";

const translate = vi.fn();
vi.mock("../sarvam", () => ({ sarvam: () => ({ text: { translate } }) }));

const { insurer, claimNumber, policyNumber, patient } = sampleClaim.letter;
const letter = draftLetter(
  toDigest(sampleClaim, sampleFindings),
  { insurer, claimNumber, policyNumber, patient },
  "2026-12-27",
)!;

// In braces: a function returned from here would be called as the clean-up.
beforeEach(() => {
  translate.mockReset();
});

describe("the sample letter", () => {
  it("is stored in every language, so that the sample costs nothing", () => {
    const missing = (Object.keys(LOCALES) as Locale[])
      .filter((locale) => locale !== "en")
      .filter((locale) => !(letterId(locale, letter) in recorded));
    // After changing a sentence of the letter, run: npm run samples:letters
    expect(missing).toEqual([]);
  });

  it("has the same name whatever the day, because the date is not translated", () => {
    const { insurer, claimNumber, policyNumber, patient } = sampleClaim.letter;
    const later = draftLetter(
      toDigest(sampleClaim, sampleFindings),
      { insurer, claimNumber, policyNumber, patient },
      "2027-03-01",
    )!;
    expect(letterId("hi", later)).toBe(letterId("hi", letter));
  });
});

describe("translateLetter", () => {
  it("leaves printed words alone and keeps the English when a figure is lost", async () => {
    translate.mockImplementation((request: { input: string }) =>
      Promise.resolve({
        translated_text: request.input.includes("₹")
          ? "रकम काटी गई"
          : `अनुवाद ${request.input.match(/\d+/g)?.join(" ") ?? ""}`,
      }),
    );
    const blocks = await translateLetter("hi", letter);
    letter.forEach(({ text, asPrinted }, index) => {
      if (asPrinted || text.includes("₹")) expect(blocks[index]).toBe(text);
      else expect(blocks[index]).toMatch(/^अनुवाद/);
    });
    expect(translate).toHaveBeenCalledWith(
      expect.objectContaining({ model: "sarvam-translate:v1", target_language_code: "hi-IN" }),
    );
  });
});
