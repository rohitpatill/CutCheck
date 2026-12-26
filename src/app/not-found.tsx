import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { getLanguage } from "@/i18n/load";

export default async function NotFound() {
  const { t } = await getLanguage();
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <h1 className="text-4xl font-bold tracking-tight">{t("error.notFound")}</h1>
        <Link href="/" className="mt-6 inline-block font-semibold underline underline-offset-4">
          {t("error.home")}
        </Link>
      </div>
    </main>
  );
}
