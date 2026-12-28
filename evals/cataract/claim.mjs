/**
 * Unseen claim 1 of 3: a day-care cataract operation where the insurer is
 * mostly right. It has what the sample lacks: a sub-limit spread over three
 * bill lines, a date window, and a co-payment taken on the wrong base.
 * All names are invented. The answers below were fixed on 28 Dec 2026 before
 * the first run, and the app was not changed to fit them.
 */

/** [date, description, gross, discount] */
export const ledger = [
  ["02/08/2026", "Biometry and A-scan (pre-operative work-up)", 2400, 0],
  ["18/09/2026", "ECG and fasting blood sugar", 1800, 0],
  ["20/09/2026", "Registration and file charges", 500, 0],
  ["20/09/2026", "Day care bed charges", 2500, 0],
  ["20/09/2026", "Consultation, ophthalmic surgeon", 1500, 0],
  ["20/09/2026", "Phacoemulsification surgery package, right eye", 38000, 0],
  ["20/09/2026", "Intraocular lens, foldable", 18000, 0],
  ["20/09/2026", "Operation theatre and anaesthesia", 6000, 0],
  ["20/09/2026", "Surgical consumables kit", 4900, 0],
  ["20/09/2026", "Nursing charges", 1000, 0],
  ["20/09/2026", "Eye drops and medicines", 1150, 0],
  ["20/09/2026", "Attendant meals", 900, 0],
];
export const billTotal = ledger.reduce((total, [, , gross, less]) => total + gross - less, 0);

const beforeCopay = [
  // [description, billed, deducted, reason, clause, stamp, contestable]
  ["Cataract surgery", 62000, 22000, "Restricted to cataract limit per eye", "3.3", "backed", 0],
  ["Registration and file charges", 500, 500, "Not payable", "5.2", "backed", 0],
  [
    "Biometry and A-scan dated 02/08/2026",
    2400,
    2400,
    "Incurred more than 30 days before admission",
    "2.3",
    "backed",
    0,
  ],
  ["Eye drops and medicines", 1150, 1150, "Not payable", "", "unexplained", 1150],
  ["Attendant meals", 900, 900, "Food for attendants", "5.4", "backed", 0],
];
const others = beforeCopay.reduce((total, [, , amount]) => total + amount, 0);
// The insurer took 10% of the whole bill. The policy says 10% of what is left
// after the other deductions.
const copayTaken = Math.round(billTotal * 0.1);
const copayAllowed = Math.round((billTotal - others) * 0.1);

export const deductions = [
  ...beforeCopay,
  [
    "Co-payment",
    billTotal,
    copayTaken,
    "10% co-payment",
    "3.6",
    "contradicted",
    copayTaken - copayAllowed,
  ],
];
export const deductedTotal = others + copayTaken;
export const paidTotal = billTotal - deductedTotal;
