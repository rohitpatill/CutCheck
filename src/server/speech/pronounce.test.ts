import { describe, expect, it } from "vitest";
import { forVoice } from "./pronounce";

describe("forVoice", () => {
  it.each([
    ["₹3,15,350, ಕಡಿತ", "3,15,000 ಮುನ್ನೂರ ಐವತ್ತು ರೂಪಾಯಿ, ಕಡಿತ"],
    ["₹24,850.", "24,000 ಎಂಟುನೂರ ಐವತ್ತು ರೂಪಾಯಿ."],
    ["₹150.", "ನೂರ ಐವತ್ತು ರೂಪಾಯಿ."],
  ])("spells the fifty in %s", (text, expected) => {
    expect(forVoice("kn", text)).toBe(expected);
  });

  it.each(["₹1,050", "₹75,475", "₹350,000", "₹1,250.50", "₹17,500", "₹1,50,000"])(
    "leaves %s alone",
    (text) => {
      expect(forVoice("kn", text)).toBe(text);
    },
  );

  it("leaves other languages alone", () => {
    expect(forVoice("te", "₹3,15,350")).toBe("₹3,15,350");
  });
});
