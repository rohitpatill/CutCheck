"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { CaseView } from "@/components/case/case-view";
import { SiteFooter } from "@/components/site-footer";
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
  const { readings, start, clear } = useReadings();
  const { verdicts, check } = useVerdicts();
  const [isOpen, setIsOpen] = useState(false);
  const claim = toClaim(readings);
  const sources = toSources(readings);

  const added = DOCUMENT_KINDS.filter((kind) => readings[kind].state === "done").length;
  const hasFiles = DOCUMENT_KINDS.some((kind) => readings[kind].state !== "empty");
  const isReady = claim !== null;

  useEffect(() => {
    if (isOpen) window.scrollTo({ top: 0, behavior: "instant" });
  }, [isOpen]);

  // A reload would lose the documents, so the browser asks before leaving.
  useEffect(() => {
    if (!hasFiles) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [hasFiles]);

  // The button may be below the screen when the last document has been read.
  const checkButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!isReady || isOpen) return;
    const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    checkButton.current?.scrollIntoView({ block: "nearest", behavior: isCalm ? "auto" : "smooth" });
  }, [isReady, isOpen]);

  if (isOpen && claim && sources) {
    return (
      <>
        <SiteHeader>
          <button
            type="button"
            className="-my-2 py-2 text-right text-sm leading-snug font-semibold underline underline-offset-4"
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
              onRemove={() => clear(kind)}
            />
          ))}
        </div>
        <div className="mt-5 flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
          <p className="max-w-[62ch] text-sm text-ink-soft">{t("intake.privacy")}</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            {!isReady && (
              <p role="status" className="amount w-full text-sm font-semibold md:text-right">
                {t("intake.added", { count: added })}
              </p>
            )}
            <button
              ref={checkButton}
              type="button"
              disabled={!claim}
              onClick={() => {
                if (!claim) return;
                setIsOpen(true);
                void check(claim);
              }}
              className={`h-12 scroll-mb-24 rounded-md bg-ink px-6 font-semibold text-sheet transition-colors hover:bg-ink/85 disabled:bg-line disabled:text-ink-soft ${
                isReady ? "ready" : ""
              }`}
            >
              {t("intake.check")}
            </button>
            <Link href="/sample" className="-my-2 py-2 font-semibold underline underline-offset-4">
              {t("intake.sample")}
            </Link>
          </div>
        </div>
      </section>
      <SiteFooter />
    </>
  );
}
