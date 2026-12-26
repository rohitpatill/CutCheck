import "server-only";
import type { Locale } from "@/i18n/locales";
import { isSigned, sign } from "../signing";

const body = (locale: Locale, text: string) => JSON.stringify([locale, text]);

export const signAnswer = (locale: Locale, text: string) => sign("answer", body(locale, text));

export const isSignedAnswer = (locale: Locale, text: string, signature: string) =>
  isSigned("answer", body(locale, text), signature);
