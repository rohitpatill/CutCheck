import "server-only";
import type { DocumentKind } from "@/domain/claim";

/**
 * Schemas sent to Sarvam Extract. Descriptions name the labels Indian insurers
 * and hospitals print, and say when to return null rather than guess.
 */
type Field =
  | { type: "string" | "number"; description: string }
  | { type: "array"; description: string; items: ObjectField };
interface ObjectField {
  type: "object";
  properties: Record<string, Field>;
}

const text = (description: string): Field => ({ type: "string", description });
const rupees = (description: string): Field => ({
  type: "number",
  description: `${description} In INR, digits only.`,
});
const date = (description: string): Field => ({
  type: "string",
  description: `${description} As YYYY-MM-DD; Indian dates print the day first. Null if not printed.`,
});
const rows = (description: string, properties: Record<string, Field>): Field => ({
  type: "array",
  description,
  items: { type: "object", properties },
});

const letter: ObjectField = {
  type: "object",
  properties: {
    insurer: text("Name of the insurance company that issued the letter."),
    claim_number: text("Claim number, claim ID or CCN."),
    policy_number: text("Policy number."),
    patient: text("Name of the patient or insured person."),
    letter_date: date("Date the letter was issued."),
    documents_received_date: date("Date the insurer received the claim or the last document."),
    claimed_amount: rupees("Total amount claimed or billed."),
    total_deducted: rupees("Printed total of all deductions or disallowed amounts."),
    paid_amount: rupees("Net amount approved, settled or payable after deductions."),
    deductions: rows(
      "Every row of the deduction or disallowance table, in printed order. Never include the total row.",
      {
        description: text("What was deducted, as printed."),
        amount: rupees("Amount deducted or disallowed in this row."),
        billed_amount: rupees(
          "Amount billed or claimed in this row, when the table has such a column. Null if it has none.",
        ),
        reason: text("The insurer's reason or remark for this row, word for word. Null if blank."),
        cited_clause: text(
          "Policy clause number cited for this row, such as 4.2. Null if blank or a dash.",
        ),
      },
    ),
  },
};

const bill: ObjectField = {
  type: "object",
  properties: {
    hospital: text("Name of the hospital."),
    bill_number: text("Bill or invoice number."),
    patient: text("Name of the patient."),
    admission_date: date("Date of admission."),
    discharge_date: date("Date of discharge."),
    total: rupees("Gross total of the bill before any advance or payment."),
    lines: rows(
      "Every individual charge on the bill, in printed order. Never include subtotal or total rows.",
      {
        section: text("Section heading the charge is printed under, such as Pharmacy."),
        description: text("Description of the charge, as printed."),
        quantity: { type: "number", description: "Quantity, days or units. Null if not printed." },
        rate: rupees("Rate per unit. Null if not printed."),
        amount: rupees("Amount of this charge."),
      },
    ),
  },
};

const policy: ObjectField = {
  type: "object",
  properties: {
    insurer: text("Name of the insurance company."),
    product: text("Name of the insurance product or plan."),
    policy_number: text("Policy number."),
    sum_insured: rupees("Sum insured printed in the policy schedule."),
    room_rent_limit_per_day: rupees(
      "Maximum room rent per day in the policy schedule. Null if there is no rupee limit.",
    ),
    room_rent_limit_percent: {
      type: "number",
      description:
        "Maximum room rent per day in the policy schedule when it is printed as a percentage of the sum insured, such as 1. Null otherwise.",
    },
    copay_percent: {
      type: "number",
      description: "Co-payment percentage in the policy schedule. Null if none.",
    },
    copay_condition: text(
      "Condition printed in the schedule for when co-payment applies, word for word. Null if none.",
    ),
    first_inception_date: date("Date the insured was first covered."),
    date_of_birth: date("Date of birth of the insured person."),
  },
};

export const EXTRACT_SCHEMAS: Record<DocumentKind, ObjectField> = { letter, bill, policy };
