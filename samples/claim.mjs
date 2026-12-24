/**
 * The sample claim. Every person, insurer, hospital and figure is invented.
 * The PDFs are generated from this file, so it is also the ground truth.
 */
export const claim = {
  patient: "Savitri Deshmukh",
  insurer: "Suraksha General Insurance Co. Ltd.",
  hospital: "Nirmala Multispeciality Hospital",
  policyNumber: "SGI/FHP/2026/0048213",
  claimNumber: "CLM-26-1177402",
  billNumber: "NMH/IP/26-27/08114",
};

export const bill = [
  [
    "Room and nursing",
    [
      ["Single private room, 10 to 14 Nov 2026", 4, 8000],
      ["Nursing charges", 4, 1200],
    ],
  ],
  [
    "Professional fees",
    [
      ["Surgeon fee, total knee replacement (right)", 1, 60000],
      ["Assistant surgeon fee", 1, 12000],
      ["Anaesthetist fee", 1, 18000],
      ["Physician visit", 4, 1000],
    ],
  ],
  ["Operation theatre", [["Operation theatre charges, major", 1, 35000]]],
  [
    "Implants",
    [
      ["Total knee implant, cobalt-chromium", 1, 84000],
      ["Bone cement with antibiotic, 40 g", 2, 4000],
    ],
  ],
  [
    "Pharmacy",
    [
      ["Inj. Cefuroxime 1.5 g", 6, 410],
      ["Inj. Paracetamol 1 g", 12, 385],
      ["Inj. Enoxaparin 40 mg", 5, 620],
      ["Inj. Tranexamic acid 500 mg", 4, 190],
      ["Ringer lactate 500 ml", 10, 96],
      ["Inj. Bupivacaine heavy 0.5%", 2, 155],
      ["Inj. Pantoprazole 40 mg", 8, 145],
      ["Epidural infusion, ropivacaine 0.2%", 4, 1480],
      ["Discharge medicines, 15 days", 1, 9110],
    ],
  ],
  [
    "Diagnostics",
    [
      ["Pre-operative blood profile", 1, 3850],
      ["ECG", 1, 650],
      ["2D echocardiogram", 1, 3200],
      ["X-ray knee, pre-operative", 2, 700],
      ["X-ray knee, post-operative", 2, 700],
      ["Complete blood count", 3, 450],
      ["Renal function test", 2, 900],
      ["HbA1c", 1, 950],
    ],
  ],
  ["Physiotherapy", [["Physiotherapy session", 4, 800]]],
  [
    "Consumables",
    [
      ["Sterile gloves, pair", 24, 45],
      ["Disposable drape and gown kit", 1, 3900],
      ["Surgical mask and cap", 20, 20],
      ["Suction tubing", 2, 285],
      ["Crepe bandage", 4, 225],
      ["Underpad", 10, 90],
      ["Thermometer and toiletry kit", 1, 850],
      ["Syringe and cannula set", 1, 1250],
    ],
  ],
  ["Administration", [["Registration and admission charges", 1, 1500]]],
];

export const deductions = [
  [
    "Room rent above eligibility",
    12000,
    "Room rent restricted to ₹5,000 per day for 4 days",
    "3.1",
  ],
  [
    "Surgeon, anaesthetist, visits, theatre, nursing, physiotherapy",
    51375,
    "Proportionate deduction at 37.5% due to higher room category",
    "3.2",
  ],
  ["Pharmacy", 10650, "Proportionate deduction at 37.5% due to higher room category", "3.2"],
  ["Implants", 34500, "Proportionate deduction at 37.5% due to higher room category", "3.2"],
  ["Diagnostics", 5475, "Proportionate deduction at 37.5% due to higher room category", "3.2"],
  ["Surgeon fee", 15000, "Exceeds reasonable and customary charges", ""],
  ["Non-medical items", 9850, "Not payable as per policy terms", ""],
  ["Registration and admission charges", 1500, "Administrative charges not payable", "5.4"],
  [
    "Co-payment at 10% of admissible amount",
    17500,
    "Co-payment applicable as per policy schedule",
    "3.4",
  ],
];

const total = (amounts) => amounts.reduce((a, b) => a + b, 0);

export const billTotal = total(
  bill.flatMap(([, lines]) => lines.map(([, quantity, rate]) => quantity * rate)),
);
export const deductedTotal = total(deductions.map(([, amount]) => amount));
export const paidTotal = billTotal - deductedTotal;

/** The right stamp for each deduction, in the letter's order, decided by hand. */
export const stamps = [
  "backed", // ₹3,000 a day over the limit, for 4 days
  "backed", // clause 1.1 names every one of these charges
  "contradicted", // clause 1.1 leaves out pharmacy
  "contradicted", // clause 1.1 leaves out implants
  "contradicted", // clause 1.1 leaves out diagnostics
  "unexplained", // no clause and no comparison of rates
  "unexplained", // no clause and no list of items
  "backed", // clause 5.4 names these charges
  "unclear", // depends on an age the schedule does not give
];
