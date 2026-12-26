"use client";

import { SiteHeader } from "@/components/site-header";
import { useTranslate } from "@/i18n/provider";

export default function ErrorPage({ retry }: { error: Error; retry: () => void }) {
  const t = useTranslate();
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <h1 className="text-4xl font-bold tracking-tight">{t("error.page")}</h1>
        <p className="mt-3 text-ink-soft">{t("error.page.note")}</p>
        <button
          type="button"
          onClick={() => retry()}
          className="mt-6 h-12 rounded-md bg-ink px-6 font-semibold text-sheet"
        >
          {t("error.retry")}
        </button>
      </div>
    </main>
  );
}
