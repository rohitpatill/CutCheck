"use client";

import { createContext, type ReactNode, useContext, useMemo } from "react";
import type { Locale } from "./locales";
import type { Messages } from "./messages/en";
import { createTranslate, type Translate } from "./translate";

const LanguageContext = createContext<{ locale: Locale; t: Translate } | null>(null);

export function LanguageProvider({
  locale,
  messages,
  children,
}: {
  locale: Locale;
  messages: Messages;
  children: ReactNode;
}) {
  const language = useMemo(() => ({ locale, t: createTranslate(messages) }), [locale, messages]);
  return <LanguageContext value={language}>{children}</LanguageContext>;
}

export function useLanguage() {
  const language = useContext(LanguageContext);
  if (!language) throw new Error("useLanguage needs a LanguageProvider above it.");
  return language;
}

export const useTranslate = () => useLanguage().t;
