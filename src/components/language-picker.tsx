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
    <span className="relative inline-flex overflow-hidden rounded-md">
      <select
        aria-label={t("site.language")}
        aria-busy={isPending}
        value={locale}
        disabled={isPending}
        onChange={(event) => choose(event.target.value)}
        className="h-10 max-w-32 cursor-pointer rounded-md border border-line-strong bg-sheet px-2 text-sm font-semibold disabled:cursor-progress disabled:text-ink-soft"
      >
        {(Object.keys(LOCALES) as Locale[]).map((code) => (
          <option key={code} value={code} lang={code}>
            {LOCALES[code]}
          </option>
        ))}
      </select>
      {/* The new language takes a moment to arrive. */}
      {isPending && <span aria-hidden className="reading-bar absolute inset-x-0 bottom-0 h-1" />}
    </span>
  );
}
