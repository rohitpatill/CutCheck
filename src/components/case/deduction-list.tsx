"use client";

import { useLayoutEffect, useRef } from "react";
import { ListenButton } from "@/components/speech/listen-button";
import type { Speech } from "@/components/speech/use-speech";
import type { Anchor, Deduction } from "@/domain/claim";
import { toCut } from "@/domain/digest";
import { formatRupees } from "@/domain/money";
import type { Finding } from "@/domain/verdict";
import { useTranslate } from "@/i18n/provider";
import { describeReason } from "@/i18n/reason";
import { Stamp } from "./stamp";

export function DeductionList({
  deductions,
  findings,
  isChecking,
  selectedId,
  isFolded,
  speech,
  onSelect,
  onOpen,
  onProof,
}: {
  deductions: readonly Deduction[];
  findings: readonly Finding[];
  isChecking: boolean;
  selectedId: string | null;
  /** The selected cut's explanation is put away. */
  isFolded: boolean;
  speech: Speech;
  onSelect: (id: string) => void;
  onOpen: (anchor: Anchor) => void;
  /** Shows the marked pages for the selected deduction. */
  onProof: () => void;
}) {
  const t = useTranslate();
  // Closing the open cut above shortens the page. The tapped row must stay
  // under the finger, so the page is moved by as much as the row moved.
  const tapped = useRef<{ row: HTMLElement; top: number }>(undefined);
  useLayoutEffect(() => {
    const last = tapped.current;
    tapped.current = undefined;
    if (!last) return;
    const moved = last.row.getBoundingClientRect().top - last.top;
    if (moved !== 0) window.scrollBy({ top: moved, behavior: "instant" });
  });

  // When the last stamp arrives the cuts are put in order. Each row glides to
  // its new place, so the person can follow where it went.
  const list = useRef<HTMLUListElement>(null);
  const places = useRef(new Map<string, number>());
  const order = deductions.map(({ id }) => id).join();
  const lastOrder = useRef(order);
  useLayoutEffect(() => {
    const rows = [...(list.current?.querySelectorAll<HTMLElement>("[data-cut]") ?? [])];
    const from = places.current;
    const start = list.current?.getBoundingClientRect().top ?? 0;
    const now = new Map(
      rows.map((row) => [row.dataset.cut!, row.getBoundingClientRect().top - start]),
    );
    const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (lastOrder.current !== order && !isCalm) {
      for (const row of rows) {
        const moved = (from.get(row.dataset.cut!) ?? 0) - (now.get(row.dataset.cut!) ?? 0);
        if (from.has(row.dataset.cut!) && moved !== 0) {
          row.animate([{ transform: `translateY(${moved}px)` }, { transform: "none" }], {
            duration: 450,
            easing: "cubic-bezier(0.2, 0, 0, 1)",
          });
        }
      }
    }
    lastOrder.current = order;
    places.current = now;
  });

  if (deductions.length === 0) {
    return <p className="mt-8 border-t border-line-strong pt-5">{t("case.empty")}</p>;
  }
  return (
    <ul ref={list} className="mt-8 border-t border-line-strong">
      {deductions.map((deduction) => {
        const isSelected = deduction.id === selectedId;
        const finding = findings.find(({ deductionId }) => deductionId === deduction.id);
        const clause = deduction.citedClause
          ? t("case.clause", { number: deduction.citedClause })
          : t("case.noClause");
        return (
          <li
            key={deduction.id}
            data-cut={deduction.id}
            className="scroll-mt-2 border-b border-line"
          >
            <button
              type="button"
              aria-pressed={isSelected}
              aria-expanded={finding ? isSelected && !isFolded : undefined}
              onClick={({ currentTarget: row }) => {
                tapped.current = { row, top: row.getBoundingClientRect().top };
                onSelect(deduction.id);
              }}
              className={`grid w-full grid-cols-[minmax(0,1fr)_auto] gap-x-4 px-3 py-3.5 text-left transition-colors ${
                isSelected ? "bg-marker" : "hover:bg-marker-soft"
              }`}
            >
              <span className="leading-snug font-semibold">{deduction.description}</span>
              <span className="amount text-lg leading-snug font-semibold">
                {formatRupees(deduction.amount)}
              </span>
              <span
                className={`col-span-2 mt-0.5 text-sm ${isSelected ? "text-ink" : "text-ink-soft"}`}
              >
                {deduction.reason ?? t("case.noReason")} ({clause})
              </span>
              <span className="col-span-2 mt-2 flex h-7 items-center justify-between">
                {finding ? (
                  <Stamp stamp={finding.stamp} />
                ) : (
                  isChecking && (
                    <span aria-hidden className="reading-bar h-1 w-40 [--bar:var(--color-ink)]" />
                  )
                )}
                {finding && (
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    aria-hidden
                    className={`size-5 shrink-0 stroke-current transition-transform duration-200 ${
                      isSelected && !isFolded ? "rotate-180" : "text-ink-soft"
                    }`}
                  >
                    <path
                      d="m5 7.5 5 5 5-5"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </span>
            </button>
            {isSelected && !isFolded && finding && (
              <Explanation
                deduction={deduction}
                finding={finding}
                speech={speech}
                onOpen={onOpen}
                onProof={onProof}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}

function Explanation({
  deduction,
  finding,
  speech,
  onOpen,
  onProof,
}: {
  deduction: Deduction;
  finding: Finding;
  speech: Speech;
  onOpen: (anchor: Anchor) => void;
  onProof: () => void;
}) {
  const t = useTranslate();
  return (
    <div className="appear bg-sheet px-3 pt-3 pb-5">
      <p className="max-w-[60ch]">{describeReason(t, finding.reason)}</p>
      <div className="mt-4 flex flex-wrap items-start gap-3">
        <ListenButton
          id={deduction.id}
          spoken={{ cut: toCut(deduction, finding) }}
          speech={speech}
          about={deduction.description}
        />
        {/* A laptop shows the pages beside the list all the time. */}
        <button
          type="button"
          onClick={onProof}
          className="inline-flex h-11 items-center gap-2 rounded-md border border-ink bg-marker px-4 text-sm font-semibold transition-colors hover:bg-marker-soft lg:hidden"
        >
          <svg viewBox="0 0 20 20" className="size-4.5 fill-current" aria-hidden>
            <path d="M5 2h7l4 4v12H5zm6.5 1.5V7H15zM7 10v1.5h7V10zm0 3.5V15h7v-1.5z" />
          </svg>
          {t("ask.proof")}
        </button>
      </div>
      {finding.quotes.map(({ passage, text }) => (
        <figure key={passage.id + text} className="mt-4 border-l-4 border-marker pl-3">
          <figcaption className="text-sm text-ink-soft">
            <button
              type="button"
              onClick={() => onOpen(passage.anchor)}
              className="-my-2 py-2 text-left underline underline-offset-4 hover:text-ink"
            >
              {t("case.policySays", { page: passage.anchor.page })}
            </button>
          </figcaption>
          <blockquote lang="en-IN" className="mt-1 max-w-[62ch] font-serif text-sm leading-relaxed">
            {text}
          </blockquote>
        </figure>
      ))}
    </div>
  );
}
