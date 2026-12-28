import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getLanguage } from "@/i18n/load";

export default async function NotFound() {
  const { t } = await getLanguage();
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto min-h-[60svh] max-w-7xl px-4 pt-16 pb-16 sm:px-6">
        <h1 className="text-4xl font-bold tracking-tight">{t("error.notFound")}</h1>
        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
          <Link
            href="/"
            className="inline-flex h-12 items-center rounded-md bg-ink px-6 font-semibold text-sheet transition-colors hover:bg-ink/85"
          >
            {t("error.home")}
          </Link>
          <Link href="/sample" className="-my-2 py-2 font-semibold underline underline-offset-4">
            {t("intake.sample")}
          </Link>
        </div>
      </div>
      <SiteFooter />
    </main>
  );
}
