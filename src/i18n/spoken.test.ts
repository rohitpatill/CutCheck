import { describe, expect, it } from "vitest";
import recorded from "@/data/recorded-speech.json";
import { sampleClaim, sampleFindings } from "@/data/sample";
import { toDigest } from "@/domain/digest";
import { rupeeAmounts } from "@/domain/money";
import { speechId } from "@/server/speech/speak";
import { getTranslate } from "./load";
import { type Locale, LOCALES } from "./locales";
import { speakCut, speakResult } from "./spoken";

const digest = toDigest(sampleClaim, sampleFindings);

describe.each(Object.keys(LOCALES) as Locale[])("spoken words in %s", (locale) => {
  it("say every total, fill every gap and fit one request", async () => {
    const t = await getTranslate(locale);
    const result = speakResult(t, digest);
    const { claimed, deducted, paid, summary } = digest;
    expect(rupeeAmounts(result)).toEqual(
      expect.arrayContaining([claimed, deducted, paid, summary.contestable]),
    );
    for (const text of [result, ...digest.cuts.map((cut) => speakCut(t, cut))]) {
      expect(text).not.toMatch(/[{}]|undefined|null/);
      expect(text.length).toBeLessThan(2500);
    }
  });

  it("have a stored clip for the sample result", async () => {
    // If this fails, a sentence has changed: run npm run samples:speech.
    const text = speakResult(await getTranslate(locale), digest);
    expect(recorded).toContain(speechId(locale, text));
  });
});

describe("speakResult", () => {
  it("explains the largest cut of each kind that can be questioned", async () => {
    const text = speakResult(await getTranslate("en"), digest);
    expect(text).toContain("Implants, ₹34,500.");
    expect(text).toContain("Surgeon fee, ₹15,000.");
    expect(text).not.toContain("Pharmacy");
  });
});
