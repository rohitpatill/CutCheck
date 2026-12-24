import type { DocumentKind } from "@/domain/claim";
import { formatRupees } from "@/domain/money";
import type { Reason, Stamp } from "@/domain/verdict";

const percent = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

const stamps: Record<Stamp, string> = {
  contradicted: "Contradicted by your policy",
  unexplained: "Not explained",
  unclear: "Can't tell",
  backed: "Backed by your policy",
};

const stampsShort: Record<Stamp, string> = {
  contradicted: "Contradicted",
  unexplained: "Not explained",
  unclear: "Can't tell",
  backed: "Backed",
};

const documents: Record<DocumentKind, string> = {
  letter: "Letter",
  bill: "Bill",
  policy: "Policy",
};

function reason(reason: Reason): string {
  switch (reason.code) {
    case "room-rent-matches-limit":
      return `Your policy pays up to ${formatRupees(reason.limit)} a day for the room. The room cost ${formatRupees(reason.rate)} a day for ${reason.days} days, so this cut is the difference.`;
    case "room-rent-over-deducted":
      return `Your policy allows a room rent cut, but only of ${formatRupees(reason.allowed)}. The insurer took more.`;
    case "proportion-matches":
      return `The room was above your limit, so your policy lets the insurer cut these charges in the same proportion. ${percent.format(reason.percent)}% of ${formatRupees(reason.base)} matches the amount taken.`;
    case "proportion-differs":
      return `Your policy allows a cut on these charges, but we work it out as ${formatRupees(reason.expected)}. Ask the insurer to show its calculation.`;
    case "proportion-not-allowed-here":
      return "Your policy allows a proportionate cut only on certain charges. These charges are not among them.";
    case "copay-matches":
      return `Your policy asks you to pay ${percent.format(reason.percent)}% of the admissible amount, ${formatRupees(reason.base)}. The figure matches.`;
    case "copay-over-deducted":
      return `Your co-payment comes to ${formatRupees(reason.allowed)}. The insurer took more.`;
    case "limit-matches":
      return `Your policy pays up to ${formatRupees(reason.limit)} for this. The bill was ${formatRupees(reason.billed)}, so this cut is the difference.`;
    case "limit-differs":
      return "Your policy limits this charge, but the amount taken does not match the limit we found. Ask the insurer to show its calculation.";
    case "condition-not-in-documents":
      return "This cut applies only if a condition is met, and your documents do not say whether it is. Ask the insurer what it relied on.";
    case "clause-permits":
      return "Your policy says this kind of charge is not paid.";
    case "clause-forbids":
      return "Your policy rules this deduction out.";
    case "no-clause-given":
      return "The letter does not say which clause this cut is based on. You can ask for the clause and the items it covers.";
    case "no-rate-comparison":
      return "The insurer says the charge is too high but gives no rates to compare it with. You can ask for them.";
    case "figures-missing":
      return "Your policy allows this kind of cut, but a figure needed to check the amount could not be read.";
    case "wording-uncertain":
      return "The policy wording does not settle this clearly enough for us to say.";
  }
}

export const en = {
  stamps,
  stampsShort,
  documents,
  reason,
  case: {
    cut: (amount: string) => ({ amount, rest: "was cut from this claim" }),
    question: (amount: string) => ({ amount, rest: "of the cuts can be questioned" }),
    nothing: "Your policy backs these deductions",
    paid: (claimed: string, deducted: string, paid: string) =>
      `Claimed ${claimed}, cut ${deducted}, paid ${paid}`,
    copay: (value: number) =>
      `If your ${percent.format(value)}% co-payment applies, it will also come off any amount you recover.`,
    checking: "Checking each deduction against your policy. This takes about half a minute.",
    disclaimer: "This shows what your documents say. It is not legal advice.",
    retry: "Try again",
    noReason: "No reason given",
    clause: (number: string) => `clause\u00a0${number}`,
    noClause: "no clause given",
    page: (number: number) => `page ${number}`,
    policySays: "Your policy says",
    billed: (count: number) => (count === 1 ? "On the bill" : `On the bill, ${count} charges`),
    empty:
      "No deduction table was found in this letter. Check that you added the page that lists what was deducted.",
  },
  viewer: {
    label: "Your documents",
    proof: "Proof",
    choose: "Choose a view",
    opening: "Opening the document",
    failed: "This document could not be displayed.",
    area: "This scan is too unclear to mark the exact line. It is inside the outlined area.",
    openPage: "Open page",
    noProof: "Choose a deduction to see where it appears in your documents.",
    noClauseFound: "No clause in your policy was found for this deduction.",
    previous: "Previous",
    next: "Next",
    pageOf: (page: number, count: number) => `Page ${page} of ${count}`,
  },
};

export type Messages = typeof en;
