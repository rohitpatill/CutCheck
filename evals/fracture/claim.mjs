/**
 * Unseen claim 3 of 3: a cashless forearm fracture. It has what the sample
 * lacks: a yearly deductible, a waiting period that ended long ago, an
 * exclusion with its own exception, and a limit applied with a wrong figure.
 * All names are invented. The answers below were fixed on 28 Dec 2026 before
 * the first run, and the app was not changed to fit them.
 */

/** [date, description, gross, discount] */
export const ledger = [
  ["14/10/2026", "Ambulance from accident site", 4200, 0],
  ["14/10/2026", "X-ray forearm and chest, pre-operative tests", 5400, 0],
  ["14/10/2026", "Twin sharing room, 3 days at 3,500", 10500, 0],
  ["15/10/2026", "Surgeon fee, open reduction and plating", 45000, 0],
  ["15/10/2026", "Anaesthetist fee", 20000, 0],
  ["15/10/2026", "Operation theatre charges", 15000, 0],
  ["15/10/2026", "Titanium plate and screws", 32000, 0],
  ["15/10/2026", "Plaster of Paris slab, splint and dressings", 3600, 0],
  ["16/10/2026", "Medicines and injections", 8900, 0],
  ["16/10/2026", "Diabetes care: insulin, physician visits, glucose checks", 9500, 0],
  ["17/10/2026", "Admission kit", 2800, 0],
  ["17/10/2026", "Gloves and masks", 2900, 0],
  ["17/10/2026", "Documentation charges", 1600, 0],
];
export const billTotal = ledger.reduce((total, [, , gross, less]) => total + gross - less, 0);

export const deductions = [
  // [description, billed, deducted, reason, clause, stamp, contestable]
  ["Non-medical expenses", 7300, 7300, "Non-medical expenses as per list", "", "unexplained", 7300],
  [
    "Anaesthetist fee",
    20000,
    8000,
    "Exceeds reasonable and customary charges",
    "2.1",
    "unexplained",
    8000,
  ],
  // The policy pays 2,500, so 1,700 may be cut. The insurer cut 2,200.
  ["Ambulance", 4200, 2200, "Restricted to ambulance limit", "3.4", "contradicted", 500],
  ["Annual deductible", billTotal, 10000, "First claim in the policy year", "3.7", "backed", 0],
  [
    "Plaster, splint and dressings",
    3600,
    3600,
    "Consumables not payable",
    "5.3",
    "contradicted",
    3600,
  ],
  // Covered after 36 months; the schedule shows cover since March 2022.
  [
    "Diabetes care",
    9500,
    9500,
    "Pre-existing disease within waiting period",
    "4.1",
    "contradicted",
    9500,
  ],
];
export const deductedTotal = deductions.reduce((total, [, , amount]) => total + amount, 0);
export const paidTotal = billTotal - deductedTotal;
