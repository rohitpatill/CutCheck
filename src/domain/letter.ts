import type { IsoDate } from "./claim";
import type { Cut, Digest } from "./digest";
import { formatRupees } from "./money";

/** Who the letter is about, as printed on the settlement letter. */
export interface Parties {
  insurer: string | null;
  claimNumber: string | null;
  policyNumber: string | null;
  patient: string | null;
}

/**
 * One paragraph of the letter. A block that is `asPrinted` holds words copied
 * from the person's documents, which stay as they are in every language.
 */
export interface Block {
  text: string;
  asPrinted: boolean;
}

/** The insurer's own time to resolve a grievance, in days. */
export const REPLY_DAYS = 14;

const DAY_MS = 24 * 60 * 60 * 1000;
const longDate = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const inWords = (date: IsoDate) => longDate.format(new Date(`${date}T00:00:00Z`));

/** The last day for the insurer's reply to a letter received on `sentOn`. */
export function replyDue(sentOn: IsoDate): IsoDate {
  return new Date(Date.parse(`${sentOn}T00:00:00Z`) + REPLY_DAYS * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

const said = (text: string): Block => ({ text, asPrinted: false });
const printed = (text: string): Block => ({ text, asPrinted: true });

/** What the policyholder says about a cut, and what they ask for. Null when the cut stands. */
function objection({ stamp, reason }: Cut): [string, string] | null {
  const pay =
    "Please pay this amount, or state the specific clause of my policy that permits the deduction.";
  const show =
    "Please show how this amount was worked out and which clause of my policy it rests on.";
  switch (reason.code) {
    case "proportion-not-allowed-here":
      return [
        "My policy allows a proportionate deduction only on certain charges, and these charges are not among them.",
        pay,
      ];
    case "clause-forbids":
      return ["The wording of my policy rules this deduction out.", pay];
    case "room-rent-over-deducted":
      return [
        `My policy allows a room rent deduction of ${formatRupees(reason.allowed)} only.`,
        pay,
      ];
    case "limit-over-deducted":
      return [
        `My policy pays up to ${formatRupees(reason.limit)} for this, and your letter puts the bill at ${formatRupees(reason.billed)}, so only ${formatRupees(reason.allowed)} can be deducted.`,
        pay,
      ];
    case "copay-over-deducted":
      return [`The co-payment under my policy comes to ${formatRupees(reason.allowed)} only.`, pay];
    case "no-clause-given":
      return [
        "Your letter does not state the clause of my policy that this deduction is based on.",
        "Please state the specific clause relied on and list the items that were deducted.",
      ];
    case "no-rate-comparison":
      return [
        "Your letter says that the charge is too high but gives no rates to compare it with.",
        "Please share the rates this charge was compared with and the clause of my policy relied on.",
      ];
    case "condition-not-in-documents":
      return [
        "This deduction applies only if a condition in my policy is met, and my documents do not show that it is.",
        "Please tell me which fact you relied on and where it is recorded.",
      ];
    case "proportion-differs":
      return [
        `By the terms of my policy this deduction comes to ${formatRupees(reason.expected)}.`,
        show,
      ];
    default:
      if (stamp === "contradicted")
        return ["The wording of my policy does not support this deduction.", pay];
      return stamp === "backed"
        ? null
        : ["I could not confirm this deduction from my documents.", show];
  }
}

function item(cut: Cut, number: number, quoted: Set<string>): Block[] {
  const [point, request] = objection(cut) ?? ["", ""];
  const clause = cut.citedClause ? ` (clause ${cut.citedClause})` : "";
  const reason = cut.statedReason
    ? `Reason in your letter: ${cut.statedReason}${clause}`
    : "No reason is given in your letter";
  return [
    printed(`${number}. ${cut.description}: ${formatRupees(cut.amount)}. ${reason}.`),
    said(point),
    // Two quotes say enough, and a clause is quoted once however many cuts it decides.
    ...cut.quotes
      .slice(0, 2)
      .filter(({ text }) => !quoted.has(text) && quoted.add(text))
      .map(({ page, text }) => printed(`My policy, page ${page}: "${text}"`)),
    said(request),
  ];
}

/**
 * Drafts the letter that asks the insurer to pay, or to give its basis for,
 * every cut that the check could not back. Every figure and quote comes from
 * the checked claim. What the documents do not state is left as a blank in
 * square brackets for the person to fill in. Null when every cut is backed.
 */
export function draftLetter(digest: Digest, parties: Parties, today: IsoDate): Block[] | null {
  const disputed = digest.cuts.filter(
    ({ stamp }) => stamp === "contradicted" || stamp === "unexplained",
  );
  const unclear = digest.cuts.filter(({ stamp }) => stamp === "unclear");
  if (disputed.length + unclear.length === 0) return null;

  const quoted = new Set<string>();
  const { claimed, deducted, paid, letterDate, summary } = digest;
  const dated = letterDate ? ` dated ${inWords(letterDate)}` : "";
  const totals =
    claimed !== null && deducted !== null && paid !== null
      ? ` Of ${formatRupees(claimed)} claimed, ${formatRupees(deducted)} was deducted and ${formatRupees(paid)} was paid.`
      : "";

  return [
    printed(`Date: ${inWords(today)}`),
    printed(`To: The Grievance Redressal Officer, ${parties.insurer ?? "[name of the insurer]"}`),
    printed(
      `Subject: Request to review deductions. Claim ${parties.claimNumber ?? "[claim number]"}, policy ${parties.policyNumber ?? "[policy number]"}, patient ${parties.patient ?? "[name of the patient]"}`,
    ),
    said("Dear Sir or Madam,"),
    said(`I am writing about your settlement letter${dated} for the claim named above.${totals}`),
    ...(disputed.length > 0
      ? [
          said(
            `I ask you to review the deductions listed below. They concern ${formatRupees(summary.contestable)} that my policy does not allow you to deduct, or that your letter does not explain.`,
          ),
        ]
      : []),
    ...disputed.flatMap((cut, index) => item(cut, index + 1, quoted)),
    ...(unclear.length > 0 ? [said("Please also clarify the following.")] : []),
    ...unclear.flatMap((cut, index) => item(cut, disputed.length + index + 1, quoted)),
    said(
      "Paragraph 17(b) of the Master Circular on Health Insurance Business issued by IRDAI on 29 May 2024 requires that when a claim is disallowed in part, the details are given with reference to the specific terms and conditions of the policy.",
    ),
    said(
      `Please treat this letter as a grievance and reply in writing within ${REPLY_DAYS} days of receiving it. If the matter is not resolved, I may approach the Insurance Ombudsman.`,
    ),
    said("Yours faithfully,"),
    said("[Your name, address, phone number and email]"),
  ].filter(({ text }) => text !== "");
}

/** The letter as plain text, for copying into an email or a document. */
export const letterText = (blocks: readonly Block[]) => blocks.map(({ text }) => text).join("\n\n");
