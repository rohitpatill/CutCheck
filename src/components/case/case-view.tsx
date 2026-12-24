"use client";

import { useState } from "react";
import { DocumentViewer } from "@/components/viewer/document-viewer";
import type { Claim, DocumentKind } from "@/domain/claim";
import { formatRupees } from "@/domain/money";
import { reconcile } from "@/domain/reconcile";
import { Checks } from "./checks";
import { DeductionList } from "./deduction-list";

/** A URL for the sample, or the user's own file, which never leaves the browser again. */
export type DocumentSources = Record<DocumentKind, string | File>;

export function CaseView({
  claim,
  sources,
  note,
}: {
  claim: Claim;
  sources: DocumentSources;
  note?: string;
}) {
  const { letter, bill } = claim;
  const [selectedId, setSelectedId] = useState(letter.deductions[0]?.id ?? null);
  const [shown, setShown] = useState<DocumentKind>("letter");
  const selected = letter.deductions.find((deduction) => deduction.id === selectedId);

  return (
    <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-x-10 px-4 sm:px-6 lg:pb-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="pt-4 pb-10 lg:pb-16">
        {note && <p className="mb-3 text-sm text-ink-soft">{note}</p>}
        <h1 className="text-3xl leading-tight font-bold tracking-tight sm:text-4xl">
          {letter.totalDeducted === null ? (
            "Your deductions"
          ) : (
            <>
              <span className="marked amount">{formatRupees(letter.totalDeducted)}</span> was cut
              from this claim
            </>
          )}
        </h1>
        {letter.claimed !== null && letter.paid !== null && (
          <p className="mt-2 text-ink-soft">
            Claimed <span className="amount">{formatRupees(letter.claimed)}</span>, paid{" "}
            <span className="amount">{formatRupees(letter.paid)}</span>
            {letter.insurer && ` by ${letter.insurer}`}
          </p>
        )}
        <DeductionList
          deductions={letter.deductions}
          selectedId={selectedId}
          onSelect={(id) => {
            setSelectedId(id);
            setShown("letter");
          }}
        />
        <Checks checks={reconcile(letter, bill)} />
      </div>
      <DocumentViewer
        sources={sources}
        shown={shown}
        onShow={setShown}
        highlight={selected?.anchor?.document === shown ? selected.anchor : null}
      />
    </div>
  );
}
