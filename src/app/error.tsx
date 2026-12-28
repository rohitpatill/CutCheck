"use client";

import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { useTranslate } from "@/i18n/provider";

export default function ErrorPage({ retry }: { error: Error; retry: () => void }) {
  const t = useTranslate();
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto min-h-[60svh] max-w-7xl px-4 pt-16 pb-16 sm:px-6">
        <h1 className="text-4xl font-bold tracking-tight">{t("error.page")}</h1>
        <p className="mt-3 text-ink-soft">{t("error.page.note")}</p>
        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
          <button
            type="button"
            onClick={() => retry()}
            className="h-12 rounded-md bg-ink px-6 font-semibold text-sheet transition-colors hover:bg-ink/85"
          >
            {t("error.retry")}
          </button>
          <Link href="/" className="-my-2 py-2 font-semibold underline underline-offset-4">
            {t("error.home")}
          </Link>
        </div>
      </div>
      <SiteFooter />
    </main>
  );
}
