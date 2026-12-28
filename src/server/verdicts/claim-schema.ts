import "server-only";
import { z } from "zod";
import { type Claim, DOCUMENT_KINDS } from "@/domain/claim";
import type { Paise } from "@/domain/money";
import { readJsonBody } from "../json-body";

/** The claim comes back from the browser, so its shape and size are checked again. */
const MAX_BODY_BYTES = 3 * 1024 * 1024;

const text = z.string().max(500).nullable();
const long = z.string().max(20_000);
const date = z.iso.date().nullable();
const paise = z.custom<Paise>((value) => Number.isSafeInteger(value));
const anchor = z.object({
  document: z.enum(DOCUMENT_KINDS),
  page: z.number().int().positive(),
  box: z.tuple([z.number(), z.number(), z.number(), z.number()]),
  precision: z.enum(["exact", "area"]),
});

const claimSchema: z.ZodType<Claim> = z.object({
  letter: z.object({
    insurer: text,
    claimNumber: text,
    policyNumber: text,
    patient: text,
    letterDate: date,
    documentsReceivedDate: date,
    claimed: paise.nullable(),
    totalDeducted: paise.nullable(),
    paid: paise.nullable(),
    deductions: z
      .array(
        z.object({
          id: z.string().max(40),
          description: z.string().max(500),
          amount: paise,
          billed: paise.nullable().optional(),
          reason: z.string().max(2000).nullable(),
          citedClause: text,
          anchor: anchor.nullable(),
        }),
      )
      .min(1)
      .max(40),
  }),
  bill: z.object({
    hospital: text,
    billNumber: text,
    patient: text,
    admissionDate: date,
    dischargeDate: date,
    total: paise.nullable(),
    lines: z
      .array(
        z.object({
          id: z.string().max(40),
          section: text,
          description: z.string().max(500),
          quantity: z.number().nullable(),
          rate: paise.nullable(),
          amount: paise,
          anchor: anchor.nullable(),
        }),
      )
      .max(600),
  }),
  policy: z.object({
    schedule: z.object({
      insurer: text,
      product: text,
      policyNumber: text,
      sumInsured: paise.nullable(),
      roomRentLimitPerDay: paise.nullable(),
      copayPercent: z.number().min(0).max(100).nullable(),
      copayCondition: z.string().max(2000).nullable(),
      firstInceptionDate: date,
      dateOfBirth: date.optional(),
    }),
    passages: z.array(z.object({ id: z.string().max(40), text: long, anchor })).max(2000),
  }),
});

export const readClaim = (request: Request) => readJsonBody(request, claimSchema, MAX_BODY_BYTES);
