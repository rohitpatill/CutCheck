import "server-only";
import { z } from "zod";
import type { HospitalBill, PolicyPassage, PolicySchedule, SettlementLetter } from "@/domain/claim";
import { fromRupees, type Paise } from "@/domain/money";
import { rowAnchor } from "./annotations";

/**
 * Turns Sarvam's output into domain types. Model output is untrusted input:
 * a value of the wrong shape becomes null, never a guess.
 */
const BLANK = /^(?:[-–—.\s]*|n\/?a|nil|none|null|not (?:stated|mentioned|specified))$/i;

const text = z
  .unknown()
  .optional()
  .transform((value) =>
    typeof value === "string" && !BLANK.test(value) ? value.trim().replace(/\s+/g, " ") : null,
  );

const number = z
  .unknown()
  .optional()
  .transform((value) => {
    const parsed = typeof value === "string" ? Number(value.replace(/[₹,\s]/g, "") || NaN) : value;
    return typeof parsed === "number" && Number.isFinite(parsed) ? parsed : null;
  });

const rupees = number.transform((value): Paise | null =>
  value === null ? null : fromRupees(value),
);

const date = z
  .unknown()
  .optional()
  .transform((value) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const parsed = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value) ? value : null;
  });

const rows = <T extends z.ZodType>(row: T) =>
  z
    .array(row)
    .nullish()
    .transform((v) => v ?? []);

const letterResult = z.object({
  insurer: text,
  claim_number: text,
  policy_number: text,
  patient: text,
  letter_date: date,
  documents_received_date: date,
  claimed_amount: rupees,
  total_deducted: rupees,
  paid_amount: rupees,
  deductions: rows(
    z.object({
      description: text,
      amount: rupees,
      billed_amount: rupees,
      reason: text,
      cited_clause: text,
    }),
  ),
});

const billResult = z.object({
  hospital: text,
  bill_number: text,
  patient: text,
  admission_date: date,
  discharge_date: date,
  total: rupees,
  lines: rows(
    z.object({ section: text, description: text, quantity: number, rate: rupees, amount: rupees }),
  ),
});

const policyResult = z.object({
  insurer: text,
  product: text,
  policy_number: text,
  sum_insured: rupees,
  room_rent_limit_per_day: rupees,
  room_rent_limit_percent: number,
  copay_percent: number,
  copay_condition: text,
  first_inception_date: date,
  date_of_birth: date,
});

function rowAnnotation(annotations: Record<string, unknown>, list: string, index: number) {
  const value = annotations[list];
  return Array.isArray(value) ? (value as unknown[])[index] : undefined;
}

export function toLetter(result: unknown, annotations: Record<string, unknown>): SettlementLetter {
  const data = letterResult.parse(result);
  return {
    insurer: data.insurer,
    claimNumber: data.claim_number,
    policyNumber: data.policy_number,
    patient: data.patient,
    letterDate: data.letter_date,
    documentsReceivedDate: data.documents_received_date,
    claimed: data.claimed_amount,
    totalDeducted: data.total_deducted,
    paid: data.paid_amount,
    deductions: data.deductions.flatMap((row, index) =>
      row.amount === null
        ? []
        : [
            {
              id: `deduction-${index + 1}`,
              description: row.description ?? "Unnamed deduction",
              amount: row.amount,
              billed: row.billed_amount,
              reason: row.reason,
              citedClause: row.cited_clause,
              anchor: rowAnchor("letter", rowAnnotation(annotations, "deductions", index), [
                "description",
                "reason",
                "cited_clause",
                "amount",
              ]),
            },
          ],
    ),
  };
}

export function toBill(result: unknown, annotations: Record<string, unknown>): HospitalBill {
  const data = billResult.parse(result);
  return {
    hospital: data.hospital,
    billNumber: data.bill_number,
    patient: data.patient,
    admissionDate: data.admission_date,
    dischargeDate: data.discharge_date,
    total: data.total,
    lines: data.lines.flatMap((row, index) =>
      row.amount === null
        ? []
        : [
            {
              id: `line-${index + 1}`,
              section: row.section,
              description: row.description ?? "Unnamed charge",
              quantity: row.quantity,
              rate: row.rate,
              amount: row.amount,
              // The section heading is left out: it sits on a different row.
              anchor: rowAnchor("bill", rowAnnotation(annotations, "lines", index), [
                "description",
                "quantity",
                "rate",
                "amount",
              ]),
            },
          ],
    ),
  };
}

function percentOf(amount: Paise | null, percent: number | null): Paise | null {
  return amount === null || !percent ? null : (Math.round((amount * percent) / 100) as Paise);
}

export function toSchedule(result: unknown): PolicySchedule {
  const data = policyResult.parse(result);
  return {
    insurer: data.insurer,
    product: data.product,
    policyNumber: data.policy_number,
    sumInsured: data.sum_insured,
    roomRentLimitPerDay:
      data.room_rent_limit_per_day ?? percentOf(data.sum_insured, data.room_rent_limit_percent),
    copayPercent: data.copay_percent,
    copayCondition: data.copay_condition,
    firstInceptionDate: data.first_inception_date,
    dateOfBirth: data.date_of_birth,
  };
}

const parseResult = z.object({
  documents: z.array(
    z.object({
      pages: z
        .array(
          z.object({
            page_num: z.number().int().positive(),
            blocks: z
              .array(
                z.object({
                  text: z.string().nullish(),
                  bbox_norm: z.tuple([z.number(), z.number(), z.number(), z.number()]).nullish(),
                  reading_order: z.number().nullish(),
                }),
              )
              .nullish(),
          }),
        )
        .nullish(),
    }),
  ),
});

/** Parse returns bold as Markdown and tables as HTML. Passages hold plain text. */
function plain(text: string): string {
  return text
    .replace(/<\/t[dh]>\s*<t[dh][^>]*>/g, ": ")
    .replace(/<\/tr>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replaceAll("**", "")
    .trim();
}

export function toPassages(results: unknown): PolicyPassage[] {
  const pages = parseResult.parse(results).documents.flatMap((document) => document.pages ?? []);
  return pages.flatMap((page) =>
    [...(page.blocks ?? [])]
      .sort((a, b) => (a.reading_order ?? 0) - (b.reading_order ?? 0))
      .flatMap((block, index) =>
        block.text?.trim() && block.bbox_norm
          ? [
              {
                id: `p${page.page_num}-${index + 1}`,
                text: plain(block.text),
                anchor: {
                  document: "policy" as const,
                  page: page.page_num,
                  box: block.bbox_norm,
                  precision: "exact" as const,
                },
              },
            ]
          : [],
      ),
  );
}
