import type { HospitalBill, SettlementLetter } from "./claim";
import { type Paise, subtract, sum } from "./money";

export type CheckId =
  "deductions-add-up" | "paid-amount-follows" | "bill-lines-add-up" | "bill-matches-claim";

export interface Check {
  id: CheckId;
  /** The figure printed on the document, or null when it could not be read. */
  printed: Paise | null;
  /** The figure we computed, or null when an input is missing. */
  computed: Paise | null;
  status: "match" | "mismatch" | "missing";
  /** computed − printed. Null unless both are known. */
  difference: Paise | null;
}

function compare(id: CheckId, printed: Paise | null, computed: Paise | null): Check {
  if (printed === null || computed === null) {
    return { id, printed, computed, status: "missing", difference: null };
  }
  const difference = subtract(computed, printed);
  return {
    id,
    printed,
    computed,
    status: difference === 0 ? "match" : "mismatch",
    difference,
  };
}

/**
 * Checks that the figures on the documents agree with each other, to the paisa.
 * A mismatch means a misread or an error by the insurer or hospital. Either
 * way the user must see it before relying on anything computed from the figures.
 */
export function reconcile(letter: SettlementLetter, bill: HospitalBill): Check[] {
  const deducted = letter.deductions.length
    ? sum(letter.deductions.map((deduction) => deduction.amount))
    : null;
  const billed = bill.lines.length ? sum(bill.lines.map((line) => line.amount)) : null;
  const expectedPaid =
    letter.claimed !== null && deducted !== null ? subtract(letter.claimed, deducted) : null;

  return [
    compare("deductions-add-up", letter.totalDeducted, deducted),
    compare("paid-amount-follows", letter.paid, expectedPaid),
    compare("bill-lines-add-up", bill.total, billed),
    compare("bill-matches-claim", letter.claimed, bill.total),
  ];
}
