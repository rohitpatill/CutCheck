import { formatRupees } from "@/domain/money";
import type { Check, CheckId } from "@/domain/reconcile";

const LABELS: Record<CheckId, string> = {
  "deductions-add-up": "The deductions add up to the insurer's total",
  "paid-amount-follows": "Claimed minus deducted equals what was paid",
  "bill-lines-add-up": "The bill's charges add up to its total",
  "bill-matches-claim": "The bill matches the amount claimed",
};

function detail(check: Check): string {
  if (check.printed === null || check.computed === null) return "Could not be read";
  if (check.status === "match") return formatRupees(check.printed);
  return `${formatRupees(check.computed)} against ${formatRupees(check.printed)} printed`;
}

const MARKS = {
  match: { symbol: "✓", label: "Matches", className: "text-green" },
  mismatch: { symbol: "✕", label: "Does not match", className: "text-red" },
  missing: { symbol: "?", label: "Not known", className: "text-ochre" },
} as const;

export function Checks({ checks }: { checks: readonly Check[] }) {
  return (
    <section className="mt-10" aria-labelledby="checks">
      <h2 id="checks" className="text-lg font-bold">
        Do the figures agree?
      </h2>
      <ul className="mt-2 text-sm">
        {checks.map((check) => {
          const mark = MARKS[check.status];
          return (
            <li
              key={check.id}
              className="flex flex-wrap items-baseline gap-x-3 border-b border-line py-2"
            >
              <span className={`w-4 font-bold ${mark.className}`} aria-hidden>
                {mark.symbol}
              </span>
              <span className="sr-only">{mark.label}:</span>
              <span className="min-w-0 flex-1">{LABELS[check.id]}</span>
              <span
                className={`amount ${check.status === "match" ? "text-ink-soft" : mark.className}`}
              >
                {detail(check)}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
