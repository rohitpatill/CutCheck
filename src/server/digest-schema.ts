import "server-only";
import { z } from "zod";
import type { Cut, Digest } from "@/domain/digest";
import type { Paise } from "@/domain/money";
import { DEDUCTION_KINDS, type Reason, STAMP_ORDER } from "@/domain/verdict";
import { type MessageKey, en } from "@/i18n/messages/en";

const paise = z.custom<Paise>((value) => Number.isSafeInteger(value));
const date = z.iso.date().nullable();
const percent = z.number().min(0).max(100).nullable();

const isReasonCode = (code: string) => (`reason.${code}` as MessageKey) in en;
const reason = z
  .object({ code: z.string().refine(isReasonCode) })
  .catchall(z.number())
  .transform((value) => value as unknown as Reason);

/** Short enough that nobody can use the voice to read out a text of their own. */
const description = z.string().max(160);

export const cutSchema: z.ZodType<Cut> = z.object({
  id: z.string().max(40),
  description,
  amount: paise,
  statedReason: z.string().max(2000).nullable(),
  citedClause: z.string().max(500).nullable(),
  kind: z.enum(DEDUCTION_KINDS),
  stamp: z.enum(STAMP_ORDER),
  reason,
  quotes: z
    .array(z.object({ page: z.number().int().positive(), text: z.string().max(4000) }))
    .max(4),
  charges: z.array(z.object({ description: z.string().max(500), amount: paise })).max(600),
});

export const digestSchema: z.ZodType<Digest> = z.object({
  claimed: paise.nullable(),
  deducted: paise.nullable(),
  paid: paise.nullable(),
  documentsReceivedDate: date,
  letterDate: date,
  schedule: z.object({
    sumInsured: paise.nullable(),
    roomRentLimitPerDay: paise.nullable(),
    copayPercent: percent,
    copayCondition: z.string().max(2000).nullable(),
  }),
  summary: z.object({
    contradicted: paise,
    unexplained: paise,
    contestable: paise,
    copayPercent: percent,
  }),
  cuts: z.array(cutSchema).min(1).max(40),
});
