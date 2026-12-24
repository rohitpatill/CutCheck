import type { Deduction } from "@/domain/claim";
import { formatRupees } from "@/domain/money";

export function DeductionList({
  deductions,
  selectedId,
  onSelect,
}: {
  deductions: readonly Deduction[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  if (deductions.length === 0) {
    return (
      <p className="mt-8 border-t border-line-strong pt-5">
        No deduction table was found in this letter. Check that you added the page that lists what
        was deducted.
      </p>
    );
  }
  return (
    <ul className="mt-8 border-t border-line-strong">
      {deductions.map((deduction) => {
        const isSelected = deduction.id === selectedId;
        return (
          <li key={deduction.id} className="border-b border-line">
            <button
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(deduction.id)}
              className={`flex w-full items-baseline justify-between gap-4 px-3 py-3.5 text-left transition-colors ${
                isSelected ? "bg-marker" : "hover:bg-marker-soft"
              }`}
            >
              <span className="min-w-0">
                <span className="block leading-snug font-semibold">{deduction.description}</span>
                <span
                  className={`mt-0.5 block text-sm ${isSelected ? "text-ink" : "text-ink-soft"}`}
                >
                  {deduction.reason ?? "No reason given"}
                  {deduction.citedClause
                    ? ` (clause\u00a0${deduction.citedClause})`
                    : " (no clause given)"}
                </span>
              </span>
              <span className="amount text-lg font-semibold">{formatRupees(deduction.amount)}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
