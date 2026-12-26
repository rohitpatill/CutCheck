import "server-only";
import type { Cut, Digest } from "@/domain/digest";
import { formatRupees, type Paise } from "@/domain/money";
import { en } from "@/i18n/messages/en";
import { describeReason } from "@/i18n/reason";
import { createTranslate } from "@/i18n/translate";

const t = createTranslate(en);
const rupees = (amount: Paise | null) => (amount === null ? "not known" : formatRupees(amount));

/**
 * General rules a person may ask about, checked against IRDAI's 2024 master
 * circulars and the Insurance Ombudsman Rules. Nothing else is common knowledge
 * that an answer may lean on.
 */
export const NEXT_STEPS = {
  write:
    "First write to the insurer's grievance officer. Ask for the policy clause behind each cut that is contradicted or not explained, and for the items or rates it was based on.",
  wait: "The insurer has 14 days to resolve a grievance.",
  escalate:
    "If the insurer rejects the complaint, or does not reply within one month, you can go to the Insurance Ombudsman. The time limit is one year from that rejection, or from the end of that month. It is free, needs no lawyer and covers claims up to ₹50 lakh.",
};

const MOST_CHARGES = 12;

function describeCut(cut: Cut) {
  return {
    id: cut.id,
    name: cut.description,
    amount: rupees(cut.amount),
    insurer_reason: cut.statedReason ?? "none given",
    clause_cited_by_insurer: cut.citedClause ?? "none given",
    our_finding: t(`stamp.${cut.stamp}`),
    why: describeReason(t, cut.reason),
    policy_quotes: cut.quotes.map(({ page, text }) => `Page ${page}: ${text}`),
    bill_charges: cut.charges
      .slice(0, MOST_CHARGES)
      .map(({ description, amount }) => `${description}: ${rupees(amount)}`),
  };
}

/** What the voice may talk about: this claim as checked, in English, and nothing else. */
export function toFacts({ summary, schedule, ...digest }: Digest) {
  return {
    totals: {
      claimed: rupees(digest.claimed),
      cut_by_insurer: rupees(digest.deducted),
      paid: rupees(digest.paid),
      can_be_questioned: rupees(summary.contestable),
      contradicted_by_policy: rupees(summary.contradicted),
      not_explained: rupees(summary.unexplained),
    },
    dates: {
      insurer_received_documents: digest.documentsReceivedDate ?? "not known",
      settlement_letter: digest.letterDate ?? "not known",
    },
    policy: {
      sum_insured: rupees(schedule.sumInsured),
      room_rent_limit_per_day: rupees(schedule.roomRentLimitPerDay),
      co_payment:
        schedule.copayPercent === null
          ? "none found"
          : `${schedule.copayPercent}%. ${schedule.copayCondition ?? ""}`,
    },
    co_payment_note:
      summary.copayPercent === null
        ? undefined
        : t("case.copay", { percent: String(summary.copayPercent) }),
    cuts_most_useful_to_question_first: digest.cuts.map(describeCut),
    next_steps: NEXT_STEPS,
  };
}
export type Facts = ReturnType<typeof toFacts>;
