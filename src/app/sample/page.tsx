import type { Metadata } from "next";
import Link from "next/link";
import { CaseView } from "@/components/case/case-view";
import { SiteHeader } from "@/components/site-header";
import { sampleClaim, sampleFiles, sampleFindings } from "@/data/sample";

export const metadata: Metadata = { title: "Sample claim" };

export default function SamplePage() {
  return (
    <main>
      <SiteHeader>
        <Link href="/#add" className="text-sm font-semibold underline underline-offset-4">
          Check your own claim
        </Link>
      </SiteHeader>
      <CaseView
        claim={sampleClaim}
        verdicts={{ state: "done", findings: sampleFindings }}
        sources={sampleFiles}
        note="Sample claim. The people, insurer and hospital are fictional."
      />
    </main>
  );
}
