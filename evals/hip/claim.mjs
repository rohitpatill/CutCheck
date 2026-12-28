/**
 * Unseen claim 2 of 3: a hip operation with a costlier room. It has what the
 * sample lacks: a proportionate cut that is right on some heads and wrong on
 * the implant, a clause cited that does not cover the item, and a co-payment
 * whose condition the schedule shows is not met.
 * All names are invented. The answers below were fixed on 28 Dec 2026 before
 * the first run, and the app was not changed to fit them.
 */

/** [description, quantity, rate] */
export const lines = [
  ["Single deluxe room", 5, 9000],
  ["Nursing charges", 5, 1200],
  ["Surgeon fee, hemiarthroplasty", 1, 60000],
  ["Anaesthetist fee", 1, 15000],
  ["Operation theatre charges", 1, 24000],
  ["Bipolar hip prosthesis (implant)", 1, 120000],
  ["Medicines and injections", 1, 18400],
  ["X-ray, blood tests and ECG", 1, 9600],
  ["Blood transfusion, 1 unit packed cells", 1, 3800],
  ["Physiotherapy in ward", 6, 1000],
  ["Walker and hip brace", 1, 4500],
];
/** [date, description, gross, discount] */
export const ledger = lines.map(([what, quantity, rate]) => ["", what, quantity * rate, 0]);
export const billTotal = ledger.reduce((total, [, , gross]) => total + gross, 0);

const beforeCopay = [
  // [description, billed, deducted, reason, clause, stamp, contestable]
  ["Room rent", 45000, 15000, "Room rent above eligibility", "3.1", "backed", 0],
  [
    "Surgeon, anaesthetist, operation theatre and nursing charges",
    105000,
    35000,
    "Proportionate deduction for higher room category",
    "3.2",
    "backed",
    0,
  ],
  [
    "Hip prosthesis",
    120000,
    40000,
    "Proportionate deduction for higher room category",
    "3.2",
    "contradicted",
    40000,
  ],
  ["Physiotherapy", 6000, 6000, "Not part of inpatient treatment", "", "unexplained", 6000],
  ["Walker and hip brace", 4500, 4500, "External aids", "5.5", "backed", 0],
  ["Blood transfusion", 3800, 3800, "Not payable", "5.5", "contradicted", 3800],
];
const others = beforeCopay.reduce((total, [, , amount]) => total + amount, 0);
// The schedule applies the co-payment only to people first insured at 61 or
// older. This person was 57, so nothing may be taken.
const copay = Math.round((billTotal - others) * 0.2);

export const deductions = [
  ...beforeCopay,
  ["Co-payment", billTotal - others, copay, "20% senior co-payment", "3.5", "contradicted", copay],
];
export const deductedTotal = others + copay;
export const paidTotal = billTotal - deductedTotal;
