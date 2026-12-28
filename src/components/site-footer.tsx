"use client";

import { useTranslate } from "@/i18n/provider";

/** Closes a page that would otherwise just stop. Not shown under a claim, which ends with its own note. */
export function SiteFooter() {
  const t = useTranslate();
  return (
    <footer className="mx-auto flex max-w-7xl flex-wrap items-baseline justify-between gap-x-8 gap-y-1 border-t border-line px-4 py-6 text-sm text-ink-soft sm:px-6">
      <span className="font-bold text-ink" translate="no">
        CutCheck
      </span>
      <p>{t("case.disclaimer")}</p>
    </footer>
  );
}
