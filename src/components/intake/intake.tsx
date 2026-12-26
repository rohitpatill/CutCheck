"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useState } from "react";
import { CaseView } from "@/components/case/case-view";
import { SiteHeader } from "@/components/site-header";
import type { DocumentSources } from "@/components/viewer/document-viewer";
import { type Claim, DOCUMENT_KINDS } from "@/domain/claim";
import { useTranslate } from "@/i18n/provider";
import { DocumentSlot } from "./document-slot";
import { type Readings, useReadings } from "./use-readings";
import { useVerdicts } from "./use-verdicts";

function toClaim({ letter, bill, policy }: Readings): Claim | null {
  if (letter.state !== "done" || bill.state !== "done" || policy.state !== "done") return null;
  if (letter.document.kind !== "letter" || bill.document.kind !== "bill") return null;
  if (policy.document.kind !== "policy") return null;
  return {
    letter: letter.document.data,
    bill: bill.document.data,
    policy: policy.document.data,
  };
}

function toSources({ letter, bill, policy }: Readings): DocumentSources | null {
  if (letter.state === "empty" || bill.state === "empty" || policy.state === "empty") return null;
  return { letter: letter.file, bill: bill.file, policy: policy.file };
}

/** Shows the landing page until all three documents are read, then the case. */
export function Intake({ children }: { children: ReactNode }) {
  const t = useTranslate();
  const { readings, start } = useReadings();
  const { verdicts, check } = useVerdicts();
  const [isOpen, setIsOpen] = useState(false);
  const claim = toClaim(readings);
  const sources = toSources(readings);

  useEffect(() => {
    if (isOpen) window.scrollTo(0, 0);
  }, [isOpen]);

  if (isOpen && claim && sources) {
    return (
      <>
        <SiteHeader>
          <button
            type="button"
            className="text-right text-sm leading-snug font-semibold underline underline-offset-4"
            onClick={() => setIsOpen(false)}
          >
            {t("intake.change")}
          </button>
        </SiteHeader>
        <CaseView claim={claim} verdicts={verdicts} sources={sources} />
      </>
    );
  }

  return (
    <>
      <SiteHeader />
      {children}
      <section aria-labelledby="add" className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <h2 id="add" className="scroll-mt-6 text-2xl font-bold tracking-tight">
          {t("intake.title")}
        </h2>
        <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-px overflow-hidden rounded-md border border-line-strong bg-line-strong md:grid-cols-3">
          {DOCUMENT_KINDS.map((kind) => (
            <DocumentSlot
              key={kind}
              kind={kind}
              reading={readings[kind]}
              onFile={(file) => void start(kind, file)}
            />
          ))}
        </div>
        <div className="mt-5 flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
          <p className="max-w-[62ch] text-sm text-ink-soft">{t("intake.privacy")}</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <button
              type="button"
              disabled={!claim}
              onClick={() => {
                if (!claim) return;
                setIsOpen(true);
                void check(claim);
              }}
              className="h-12 rounded-md bg-ink px-6 font-semibold text-sheet transition-colors hover:bg-ink/85 disabled:bg-line disabled:text-ink-soft"
            >
              {t("intake.check")}
            </button>
            <Link href="/sample" className="font-semibold underline underline-offset-4">
              {t("intake.sample")}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
