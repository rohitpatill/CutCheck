/**
 * A cashless dengue claim, built to differ from the sample in every way that
 * could hide a bug: a dated ledger with discounts, a room limit given as a
 * share of the sum insured, and a policy that forbids proportionate cuts.
 * All names are invented. Expected answers were fixed before the first run.
 */
const days = ["03/09/2026", "04/09/2026", "05/09/2026"];
const daily = [
  ["Semi-private room, bed B-214", 6500, 0],
  ["Nursing care", 900, 0],
  ["Consultant visit, internal medicine", 1200, 0],
  ["Complete blood count with platelets", 480, 48],
];
const once = {
  "03/09/2026": [
    ["Ambulance, basic life support", 3500, 0],
    ["Dengue NS1 antigen and IgM", 1850, 185],
    ["IV cannula and infusion set", 760, 0],
    ["Normal saline 500 ml x 6", 540, 0],
    ["Nitrile gloves, box", 620, 0],
  ],
  "04/09/2026": [
    ["Ultrasound abdomen", 2400, 240],
    ["Inj. Paracetamol 1 g x 3", 1155, 0],
    ["Disposable PPE kit x 2", 1900, 0],
    ["Platelet concentrate, single donor", 11500, 0],
  ],
  "05/09/2026": [
    ["Liver function test", 950, 95],
    ["Disposable bed sheets and linen kit", 980, 0],
    ["Multivitamin and probiotic course", 1280, 0],
    ["Discharge medicines, 7 days", 2140, 0],
  ],
};

/** [date, description, gross, discount] */
export const ledger = days.flatMap((day) =>
  [...daily, ...once[day]].map(([what, gross, discount]) => [day, what, gross, discount]),
);
export const billTotal = ledger.reduce((total, [, , gross, less]) => total + gross - less, 0);

const beforeCopay = [
  // [description, billed, deducted, reason, clause, stamp, contestable]
  ["Room rent", 19500, 6000, "Restricted to eligible room category", "3.1", "contradicted", 1500],
  [
    "Nursing and consultant charges",
    6300,
    1454,
    "Proportionate reduction as room opted is above entitlement",
    "3.1",
    "contradicted",
    1454,
  ],
  ["Consumables", 4260, 4260, "Non-payable items", "5.3", "contradicted", 4260],
  ["Ambulance", 3500, 1500, "Paid up to policy limit", "3.4", "backed", 0],
  [
    "Late intimation",
    billTotal,
    1000,
    "Intimation received after 48 hours",
    "6.1",
    "contradicted",
    1000,
  ],
  ["Multivitamin and probiotic", 1280, 1280, "Not related to diagnosis", "", "unexplained", 1280],
];
const others = beforeCopay.reduce((total, [, , amount]) => total + amount, 0);
const copay = Math.round((billTotal - others) * 0.2);

export const deductions = [
  ...beforeCopay,
  ["Co-payment", billTotal - others, copay, "20% co-pay", "3.5", "backed", 0],
];
export const deductedTotal = others + copay;
export const paidTotal = billTotal - deductedTotal;
