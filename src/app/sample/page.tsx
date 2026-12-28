import type { Metadata } from "next";
import Link from "next/link";
import { CaseView } from "@/components/case/case-view";
import { SiteHeader } from "@/components/site-header";
import { sampleClaim, sampleFiles, sampleFindings } from "@/data/sample";
import { getLanguage } from "@/i18n/load";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getLanguage();
  return { title: t("sample.title") };
}

export default async function SamplePage() {
  const { t } = await getLanguage();
  return (
    <main>
      <SiteHeader>
        <Link
          href="/#add"
          className="-my-2 py-2 text-right text-sm leading-snug font-semibold underline underline-offset-4"
        >
          {t("sample.own")}
        </Link>
      </SiteHeader>
      <CaseView
        claim={sampleClaim}
        verdicts={{ state: "done", findings: sampleFindings }}
        sources={sampleFiles}
        note={t("sample.note")}
      />
    </main>
  );
}
