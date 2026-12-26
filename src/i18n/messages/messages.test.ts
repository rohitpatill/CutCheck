import { describe, expect, it } from "vitest";
import { type Locale, LOCALES, preferredLocale } from "../locales";
import { createTranslate } from "../translate";
import { en } from "./en";

const files = import.meta.glob<{ default: Record<string, string> }>("./*.json", { eager: true });
const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

/** Unicode block of each language's script. */
const SCRIPTS: Record<Exclude<Locale, "en">, RegExp> = {
  hi: /\p{Script=Devanagari}/u,
  mr: /\p{Script=Devanagari}/u,
  bn: /\p{Script=Bengali}/u,
  te: /\p{Script=Telugu}/u,
  ta: /\p{Script=Tamil}/u,
  gu: /\p{Script=Gujarati}/u,
  kn: /\p{Script=Kannada}/u,
  ml: /\p{Script=Malayalam}/u,
  or: /\p{Script=Oriya}/u,
  pa: /\p{Script=Gurmukhi}/u,
};
const translated = Object.keys(LOCALES).filter((locale) => locale !== "en");

describe.each(translated)("messages in %s", (locale) => {
  const messages = files[`./${locale}.json`]!.default;

  it("has every message and nothing else", () => {
    expect(Object.keys(messages).sort()).toEqual(Object.keys(en).sort());
  });

  it("keeps every placeholder and is written in its own script", () => {
    const script = SCRIPTS[locale as keyof typeof SCRIPTS];
    const wrong = Object.entries(en).filter(([key, english]) => {
      const text = messages[key] ?? "";
      const isSame = placeholders(text).join() === placeholders(english).join();
      return !isSame || !script.test(text.replace(/\{\w+\}/g, ""));
    });
    expect(wrong.map(([key]) => key)).toEqual([]);
  });
});

describe("createTranslate", () => {
  it("fills placeholders and leaves unknown ones visible", () => {
    const t = createTranslate({ ...en });
    expect(t("viewer.pageOf", { page: 2, count: 4 })).toBe("Page 2 of 4");
    expect(t("viewer.pageOf", { page: 2 })).toBe("Page 2 of {count}");
  });
});

describe("preferredLocale", () => {
  it.each([
    ["mr-IN,mr;q=0.9,en;q=0.8", "mr"],
    ["fr-FR,ta;q=0.7,en;q=0.5", "ta"],
    ["en;q=0.5,kn;q=0.9", "kn"],
    ["fr", "en"],
    [null, "en"],
  ])("reads %s as %s", (header, expected) => {
    expect(preferredLocale(header)).toBe(expected);
  });
});
