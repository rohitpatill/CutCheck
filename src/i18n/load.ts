import "server-only";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { isLocale, type Locale, LOCALE_COOKIE, preferredLocale } from "./locales";
import type { Messages } from "./messages/en";
import { createTranslate } from "./translate";

const LOADERS: Record<Locale, () => Promise<Messages>> = {
  en: async () => (await import("./messages/en")).en,
  hi: async () => (await import("./messages/hi.json")).default,
  bn: async () => (await import("./messages/bn.json")).default,
  mr: async () => (await import("./messages/mr.json")).default,
  te: async () => (await import("./messages/te.json")).default,
  ta: async () => (await import("./messages/ta.json")).default,
  gu: async () => (await import("./messages/gu.json")).default,
  kn: async () => (await import("./messages/kn.json")).default,
  ml: async () => (await import("./messages/ml.json")).default,
  or: async () => (await import("./messages/or.json")).default,
  pa: async () => (await import("./messages/pa.json")).default,
};

export const getTranslate = async (locale: Locale) => createTranslate(await LOADERS[locale]());

/** The visitor's choice, or else the language their browser asks for. */
export const getLanguage = cache(async () => {
  const chosen = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale = isLocale(chosen)
    ? chosen
    : preferredLocale((await headers()).get("accept-language"));
  const messages = await LOADERS[locale]();
  return { locale, messages, t: createTranslate(messages) };
});
