"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { type Locale, LOCALE_COOKIE, LOCALES } from "@/i18n/locales";
import { useLanguage } from "@/i18n/provider";

const ONE_YEAR = 60 * 60 * 24 * 365;

/** Changes the language in place, so an open claim stays open. */
export function LanguagePicker() {
  const { locale, t } = useLanguage();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function choose(next: string) {
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
    startTransition(() => router.refresh());
  }

  return (
    <select
      aria-label={t("site.language")}
      value={locale}
      disabled={isPending}
      onChange={(event) => choose(event.target.value)}
      className="h-10 max-w-32 cursor-pointer rounded-md border border-line-strong bg-sheet px-2 text-sm font-semibold"
    >
      {(Object.keys(LOCALES) as Locale[]).map((code) => (
        <option key={code} value={code} lang={code}>
          {LOCALES[code]}
        </option>
      ))}
    </select>
  );
}
