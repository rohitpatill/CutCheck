"use client";

import { useMemo, useState } from "react";
import {
  type DocumentSources,
  DocumentViewer,
  type View,
} from "@/components/viewer/document-viewer";
import { AskPanel } from "@/components/ask/ask-panel";
import { LetterPanel } from "@/components/letter/letter-panel";
import { ListenButton } from "@/components/speech/listen-button";
import { useSpeech } from "@/components/speech/use-speech";
import type { AnchorsByDocument } from "@/components/viewer/proof";
import type { Anchor, Claim, Deduction } from "@/domain/claim";
import { toDigest } from "@/domain/digest";
import { formatRupees, type Paise } from "@/domain/money";
import { reconcile } from "@/domain/reconcile";
import { type Finding, rank, summarise } from "@/domain/verdict";
import type { MessageKey } from "@/i18n/messages/en";
import { useLanguage, useTranslate } from "@/i18n/provider";
import { formatPercent } from "@/i18n/reason";
import { Breakdown } from "./breakdown";
import { Checks } from "./checks";
import { DeductionList } from "./deduction-list";

export type Verdicts =
  /** Findings arrive one by one while the rest are being checked. */
  | { state: "checking"; findings: Finding[] }
  | { state: "done"; findings: Finding[] }
  | { state: "failed"; findings: Finding[]; error: MessageKey; retry: () => void };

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
  const { t } = useLanguage();
  const { letter, bill } = claim;
  const { findings } = verdicts;
  // Totals and order wait for the last finding, so nothing moves while reading.
  const settled = verdicts.state === "done" ? findings : null;
  const [chosenId, setChosenId] = useState<string>();
  const [view, setView] = useState<View>({ tab: "proof" });
  // On a phone the documents stay out of the way until the person asks for them.
  const [isViewerOpen, setIsViewerOpen] = useState(false);
  const show = (next: View) => {
    setView(next);
    setIsViewerOpen(true);
  };
  // The sheet covers the lower part of a phone, so the cut it is about moves
  // to the top, where its words stay readable above the sheet.
  const showFromCut = (next: View) => {
    if (selectedId && window.matchMedia("(max-width: 1023px)").matches) {
      const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      document
        .querySelector(`[data-cut="${CSS.escape(selectedId)}"]`)
        ?.scrollIntoView({ behavior: isCalm ? "auto" : "smooth" });
    }
    show(next);
  };
  const speech = useSpeech();
  // A second tap on the open cut folds its explanation away.
  const [isFolded, setIsFolded] = useState(false);
  const choose = (id: string) => {
    setChosenId(id);
    setIsFolded(false);
    setView({ tab: "proof" });
  };
  const select = (id: string) => {
    if (id === selectedId) setIsFolded((folded) => !folded);
    else choose(id);
  };
  const digest = useMemo(() => settled && toDigest(claim, settled), [claim, settled]);
  const parties = useMemo(() => {
    const { insurer, claimNumber, policyNumber, patient } = letter;
    return { insurer, claimNumber, policyNumber, patient };
  }, [letter]);

  // Opens on the first in rank, which is the largest cut the user can question.
  const deductions = settled ? rank(letter.deductions, settled) : letter.deductions;
  const selectedId = chosenId ?? deductions[0]?.id ?? null;
  const deduction = letter.deductions.find(({ id }) => id === selectedId);
  const finding = findings.find(({ deductionId }) => deductionId === selectedId);
  const anchors = useMemo(() => anchorsFor(deduction, finding), [deduction, finding]);

  return (
    <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-x-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:pb-10">
      <div className="pt-4 pb-10 lg:pb-16">
        {note && <p className="mb-3 text-sm text-ink-soft">{note}</p>}
        <Headline claim={claim} findings={settled} />
        {digest && (
          <div className="mt-5">
            <ListenButton id="result" spoken={{ digest }} speech={speech} />
            <AskPanel
              digest={digest}
              speech={speech}
              onProof={(id) => {
                choose(id);
                setIsViewerOpen(true);
              }}
            />
          </div>
        )}
        {verdicts.state === "checking" && (
          <p className="mt-4 text-sm" role="status">
            {t("case.checking")}
          </p>
        )}
        {verdicts.state === "failed" && (
          <p className="mt-4 text-sm text-red" role="alert">
            {t(verdicts.error)}{" "}
            <button
              type="button"
              onClick={verdicts.retry}
              className="font-semibold text-ink underline underline-offset-4"
            >
              {t("error.retry")}
            </button>
          </p>
        )}
        {settled && <Breakdown claim={claim} findings={settled} />}
        {/* Right after the amount: the person's next question is how to get it back. */}
        {digest && <LetterPanel digest={digest} parties={parties} />}
        <DeductionList
          deductions={deductions}
          findings={findings}
          isChecking={verdicts.state === "checking"}
          selectedId={selectedId}
          isFolded={isFolded}
          speech={speech}
          onSelect={select}
          onOpen={(anchor) => showFromCut({ tab: anchor.document, focus: anchor })}
          onProof={() => showFromCut({ tab: "proof" })}
        />
        <Checks checks={reconcile(letter, bill)} />
        <p className="mt-6 text-sm text-ink-soft">{t("case.disclaimer")}</p>
      </div>
      <DocumentViewer
        sources={sources}
        view={view}
        onView={show}
        anchors={anchors}
        isChecked={finding !== undefined}
        isOpen={isViewerOpen}
        onClose={() => setIsViewerOpen(false)}
      />
    </div>
  );
}

function Headline({ claim, findings }: { claim: Claim; findings: Finding[] | null }) {
  const t = useTranslate();
  const { claimed, totalDeducted, paid } = claim.letter;
  const summary = findings && summarise(claim, findings);
  const marked = (amount: Paise) => ({
    amount: <span className="marked amount">{formatRupees(amount)}</span>,
  });

  function title() {
    if (summary) {
      return summary.contestable > 0
        ? t.rich("case.question", marked(summary.contestable))
        : t("case.nothing");
    }
    return totalDeducted === null ? t("case.title") : t.rich("case.cut", marked(totalDeducted));
  }

  return (
    <>
      <h1 className="text-3xl leading-tight font-bold tracking-tight sm:text-4xl">{title()}</h1>
      {claimed !== null && totalDeducted !== null && paid !== null && (
        <p className="mt-2 text-ink-soft">
          {t("case.paid", {
            claimed: formatRupees(claimed),
            deducted: formatRupees(totalDeducted),
            paid: formatRupees(paid),
          })}
        </p>
      )}
      {summary && summary.contestable > 0 && summary.copayPercent !== null && (
        <p className="mt-2 text-sm text-ink-soft">
          {t("case.copay", { percent: formatPercent(summary.copayPercent) })}
        </p>
      )}
    </>
  );
}
