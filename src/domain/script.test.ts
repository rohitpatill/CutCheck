import { describe, expect, it } from "vitest";
import { languageOf } from "./script";

describe("languageOf", () => {
  it.each([
    ["मेरी सर्जन की फीस क्यों काटी गई?", "en", "hi"],
    ["इम्प्लांटचे पैसे का कापले आहेत?", "en", "mr"],
    ["மருந்து பணம் ஏன் பிடித்தார்கள்?", "hi", "ta"],
    ["ଔଷଧ ଟଙ୍କା କାହିଁକି କାଟିଲେ?", "en", "or"],
    ["ਮੇਰੇ ਪੈਸੇ ਕਿਉਂ ਕੱਟੇ?", "en", "pa"],
  ] as const)("answers %s in its own language", (question, page, expected) => {
    expect(languageOf(question, page)).toBe(expected);
  });

  it("keeps the page's language for Latin letters", () => {
    expect(languageOf("surgeon ki fees kyun kati?", "hi")).toBe("hi");
    expect(languageOf("Why was the room rent cut?", "ta")).toBe("ta");
  });

  it("trusts the page between Hindi and Marathi", () => {
    expect(languageOf("रूम का किराया क्यों काटा?", "mr")).toBe("mr");
    expect(languageOf("आता मी काय करू?", "hi")).toBe("hi");
  });

  it("ignores an Indian word or two inside an English question", () => {
    expect(languageOf("Why was the कटौती made on my room rent?", "en")).toBe("en");
  });
});
