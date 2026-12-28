import type { Paise } from "./money";

export const DOCUMENT_KINDS = ["letter", "bill", "policy"] as const;
export type DocumentKind = (typeof DOCUMENT_KINDS)[number];

/** Corners as fractions of the page, from the top left: [x1, y1, x2, y2]. */
export type Box = readonly [number, number, number, number];

/** A place on a real page. Every value shown to a user should have one. */
export interface Anchor {
  document: DocumentKind;
  page: number;
  box: Box;
  /**
   * `exact` marks the text itself. `area` marks the table or block that contains
   * it, which is the most a poor scan allows.
   */
  precision: "exact" | "area";
}

/** ISO calendar date, YYYY-MM-DD. */
export type IsoDate = string;

export interface Deduction {
  id: string;
  description: string;
  amount: Paise;
  /** What the letter says was billed under this head, when its table prints that. */
  billed?: Paise | null;
  /** The insurer's stated reason, verbatim, or null when none is printed. */
  reason: string | null;
  /** The clause number the insurer cited, or null when none is printed. */
  citedClause: string | null;
  anchor: Anchor | null;
}

export interface SettlementLetter {
  insurer: string | null;
  claimNumber: string | null;
  policyNumber: string | null;
  patient: string | null;
  letterDate: IsoDate | null;
  documentsReceivedDate: IsoDate | null;
  claimed: Paise | null;
  totalDeducted: Paise | null;
  paid: Paise | null;
  deductions: Deduction[];
}

export interface BillLine {
  id: string;
  section: string | null;
  description: string;
  quantity: number | null;
  rate: Paise | null;
  amount: Paise;
  anchor: Anchor | null;
}

export interface HospitalBill {
  hospital: string | null;
  billNumber: string | null;
  patient: string | null;
  admissionDate: IsoDate | null;
  dischargeDate: IsoDate | null;
  total: Paise | null;
  lines: BillLine[];
}

export interface PolicySchedule {
  insurer: string | null;
  product: string | null;
  policyNumber: string | null;
  sumInsured: Paise | null;
  roomRentLimitPerDay: Paise | null;
  copayPercent: number | null;
  copayCondition: string | null;
  firstInceptionDate: IsoDate | null;
  dateOfBirth?: IsoDate | null;
}

/** One block of policy text as printed, used to quote and highlight clauses. */
export interface PolicyPassage {
  id: string;
  text: string;
  anchor: Anchor;
}

export interface Policy {
  schedule: PolicySchedule;
  passages: PolicyPassage[];
}

export type ReadDocument =
  | { kind: "letter"; data: SettlementLetter }
  | { kind: "bill"; data: HospitalBill }
  | { kind: "policy"; data: Policy };

export type ReadStatus = { status: "reading" } | { status: "done"; document: ReadDocument };

export interface Claim {
  letter: SettlementLetter;
  bill: HospitalBill;
  policy: Policy;
}
