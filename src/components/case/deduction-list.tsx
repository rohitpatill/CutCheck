import type { Anchor, Deduction } from "@/domain/claim";
import { formatRupees } from "@/domain/money";
import type { Finding } from "@/domain/verdict";
import { en } from "@/i18n/en";
import { Stamp } from "./stamp";

export function DeductionList({
  deductions,
  findings,
  selectedId,
  onSelect,
  onOpen,
}: {
  deductions: readonly Deduction[];
  findings: readonly Finding[] | null;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onOpen: (anchor: Anchor) => void;
}) {
  if (deductions.length === 0) {
    return <p className="mt-8 border-t border-line-strong pt-5">{en.case.empty}</p>;
  }
  return (
    <ul className="mt-8 border-t border-line-strong">
      {deductions.map((deduction) => {
        const isSelected = deduction.id === selectedId;
        const finding = findings?.find(({ deductionId }) => deductionId === deduction.id);
        const clause = deduction.citedClause
          ? en.case.clause(deduction.citedClause)
          : en.case.noClause;
        return (
          <li key={deduction.id} className="border-b border-line">
            <button
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(deduction.id)}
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
                {deduction.reason ?? en.case.noReason} ({clause})
              </span>
              <span className="col-span-2 mt-2 flex h-7 items-center">
                {finding ? (
                  <Stamp stamp={finding.stamp} />
                ) : (
                  !findings && (
                    <span aria-hidden className="reading-bar h-1 w-40 [--bar:var(--color-ink)]" />
                  )
                )}
              </span>
            </button>
            {isSelected && finding && <Explanation finding={finding} onOpen={onOpen} />}
          </li>
        );
      })}
    </ul>
  );
}

function Explanation({ finding, onOpen }: { finding: Finding; onOpen: (anchor: Anchor) => void }) {
  return (
    <div className="bg-sheet px-3 pt-3 pb-5">
      <p className="max-w-[60ch]">{en.reason(finding.reason)}</p>
      {finding.quotes.map(({ passage, text }) => (
        <figure key={passage.id + text} className="mt-4 border-l-4 border-marker pl-3">
          <figcaption className="text-sm text-ink-soft">
            {en.case.policySays},{" "}
            <button
              type="button"
              onClick={() => onOpen(passage.anchor)}
              className="font-semibold text-ink underline underline-offset-4"
            >
              {en.case.page(passage.anchor.page)}
            </button>
          </figcaption>
          <blockquote className="mt-1 max-w-[62ch] font-serif text-sm leading-relaxed">
            {text}
          </blockquote>
        </figure>
      ))}
    </div>
  );
}
