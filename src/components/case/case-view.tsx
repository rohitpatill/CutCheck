"use client";

import { useMemo, useState } from "react";
import {
  type DocumentSources,
  DocumentViewer,
  type View,
} from "@/components/viewer/document-viewer";
import type { AnchorsByDocument } from "@/components/viewer/proof";
import type { Anchor, Claim, Deduction } from "@/domain/claim";
import { formatRupees } from "@/domain/money";
import { reconcile } from "@/domain/reconcile";
import { type Finding, rank, summarise } from "@/domain/verdict";
import { en } from "@/i18n/en";
import { Breakdown } from "./breakdown";
import { Checks } from "./checks";
import { DeductionList } from "./deduction-list";

export type Verdicts =
  | { state: "checking" }
  | { state: "done"; findings: Finding[] }
  | { state: "failed"; message: string; retry: () => void };

function anchorsFor(deduction?: Deduction, finding?: Finding): AnchorsByDocument {
  const present = (anchors: (Anchor | null)[]) => anchors.filter((anchor) => anchor !== null);
  const passages = new Map(finding?.quotes.map(({ passage }) => [passage.id, passage.anchor]));
  return {
    letter: present([deduction?.anchor ?? null]),
    bill: present(finding?.billLines.map((line) => line.anchor) ?? []),
    policy: [...passages.values()],
  };
}

export function CaseView({
  claim,
  verdicts,
  sources,
  note,
}: {
  claim: Claim;
  verdicts: Verdicts;
  sources: DocumentSources;
  note?: string;
}) {
  const { letter, bill } = claim;
  const findings = verdicts.state === "done" ? verdicts.findings : null;
  const [chosenId, setChosenId] = useState<string>();
  const [view, setView] = useState<View>({ tab: "proof" });

  // Opens on the first in rank, which is the largest cut the user can question.
  const deductions = findings ? rank(letter.deductions, findings) : letter.deductions;
  const selectedId = chosenId ?? deductions[0]?.id ?? null;
  const deduction = letter.deductions.find(({ id }) => id === selectedId);
  const finding = findings?.find(({ deductionId }) => deductionId === selectedId);
  const anchors = useMemo(() => anchorsFor(deduction, finding), [deduction, finding]);

  return (
    <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-x-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:pb-10">
      <div className="pt-4 pb-10 lg:pb-16">
        {note && <p className="mb-3 text-sm text-ink-soft">{note}</p>}
        <Headline claim={claim} findings={findings} />
        {verdicts.state === "checking" && (
          <p className="mt-4 text-sm" role="status">
            {en.case.checking}
          </p>
        )}
        {verdicts.state === "failed" && (
          <p className="mt-4 text-sm text-red" role="alert">
            {verdicts.message}{" "}
            <button
              type="button"
              onClick={verdicts.retry}
              className="font-semibold text-ink underline underline-offset-4"
            >
              {en.case.retry}
            </button>
          </p>
        )}
        {findings && <Breakdown claim={claim} findings={findings} />}
        <DeductionList
          deductions={deductions}
          findings={verdicts.state === "failed" ? [] : findings}
          selectedId={selectedId}
          onSelect={(id) => {
            setChosenId(id);
            setView({ tab: "proof" });
          }}
          onOpen={(anchor) => setView({ tab: anchor.document, focus: anchor })}
        />
        <Checks checks={reconcile(letter, bill)} />
        <p className="mt-6 text-sm text-ink-soft">{en.case.disclaimer}</p>
      </div>
      <DocumentViewer
        sources={sources}
        view={view}
        onView={setView}
        anchors={anchors}
        isChecked={findings !== null}
      />
    </div>
  );
}

function Headline({ claim, findings }: { claim: Claim; findings: Finding[] | null }) {
  const { claimed, totalDeducted, paid } = claim.letter;
  const summary = findings && summarise(claim, findings);
  const title =
    summary && summary.contestable > 0
      ? en.case.question(formatRupees(summary.contestable))
      : !summary && totalDeducted !== null
        ? en.case.cut(formatRupees(totalDeducted))
        : null;

  return (
    <>
      <h1 className="text-3xl leading-tight font-bold tracking-tight sm:text-4xl">
        {title ? (
          <>
            <span className="marked amount">{title.amount}</span> {title.rest}
          </>
        ) : (
          en.case.nothing
        )}
      </h1>
      {claimed !== null && totalDeducted !== null && paid !== null && (
        <p className="mt-2 text-ink-soft">
          {en.case.paid(formatRupees(claimed), formatRupees(totalDeducted), formatRupees(paid))}
        </p>
      )}
      {summary && summary.contestable > 0 && summary.copayPercent !== null && (
        <p className="mt-2 text-sm text-ink-soft">{en.case.copay(summary.copayPercent)}</p>
      )}
    </>
  );
}
