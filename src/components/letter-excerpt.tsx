import type { Deduction, SettlementLetter } from "@/domain/claim";
import { formatRupees, subtract, ZERO } from "@/domain/money";

/** The hero picture is the sample letter's real figures, not an illustration. */
export function LetterExcerpt({
  letter,
  marked,
}: {
  letter: SettlementLetter;
  marked: readonly Deduction[];
}) {
  const totals = [
    ["Amount claimed", letter.claimed],
    ["Total deductions", letter.totalDeducted],
  ] as const;

  return (
    <figure className="bg-sheet p-5 font-serif shadow-sheet sm:rotate-1 sm:p-8">
      <figcaption className="border-b-2 border-ink pb-3 text-sm">
        Settlement of your reimbursement claim
      </figcaption>
      <table className="mt-4 w-full text-sm">
        <tbody>
          {totals.map(([label, amount]) => (
            <tr key={label}>
              <th scope="row" className="py-1 text-left font-normal">
                {label}
              </th>
              <td className="amount text-right">{formatRupees(amount ?? ZERO)}</td>
            </tr>
          ))}
          <tr className="border-t border-ink font-bold">
            <th scope="row" className="pt-2 text-left">
              Net amount paid
            </th>
            <td className="amount pt-2 text-right">
              {formatRupees(subtract(letter.claimed ?? ZERO, letter.totalDeducted ?? ZERO))}
            </td>
          </tr>
        </tbody>
      </table>
      <table className="mt-6 w-full text-sm">
        <thead>
          <tr className="border-b border-line-strong text-left">
            <th scope="col" className="pb-1.5 font-bold">
              Deducted
            </th>
            <th scope="col" className="pb-1.5 text-right font-bold">
              Amount
            </th>
          </tr>
        </thead>
        <tbody>
          {marked.map((deduction) => (
            <tr key={deduction.id} className="border-b border-line align-top">
              <td className="py-2 pr-4">
                <span className="marked">{deduction.description}</span>
                <span className="block text-xs text-ink-soft">{deduction.reason}</span>
              </td>
              <td className="amount py-2 text-right">{formatRupees(deduction.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
