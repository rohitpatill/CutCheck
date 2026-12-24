import { bill, billTotal, claim, deductedTotal, deductions, paidTotal } from "./claim.mjs";

const inr = (amount) => amount.toLocaleString("en-IN", { minimumFractionDigits: 2 });
const rows = (items) => items.join("\n");

const page = (title, css, body) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${title}</title><style>
@page { size: A4; margin: 16mm 16mm 18mm; }
* { box-sizing: border-box; }
body { margin: 0; color: #1a1a1a; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
table { width: 100%; border-collapse: collapse; }
tr, h2, h3 { break-inside: avoid; } h2, h3 { break-after: avoid; }
.n { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
.sample { margin-top: 9mm; font-size: 7.5pt; color: #6b6b6b; }
${css}</style></head><body>${body}
<p class="sample">Sample document for CutCheck. The insurer, hospital and people named here are fictional.</p>
</body></html>`;

export const letter = page(
  "Claim settlement letter",
  `body { font: 10pt/1.5 Cambria, Georgia, serif; }
  header { display: flex; justify-content: space-between; border-bottom: 2.5pt solid #0f5c63; padding-bottom: 4mm; }
  header b { font: 700 15pt/1.2 "Segoe UI", sans-serif; color: #0f5c63; display: block; }
  header span { font: 8pt/1.45 "Segoe UI", sans-serif; color: #444; }
  .ref td { padding: .6mm 0; } .ref td:first-child { width: 58mm; color: #444; }
  h1 { font-size: 12pt; margin: 6mm 0 3mm; }
  .sum { margin: 4mm 0; } .sum td { border: .5pt solid #888; padding: 1.6mm 2.5mm; }
  .ded { font-size: 9pt; line-height: 1.35; } .ded th { background: #e3eeee; text-align: left; font-weight: 700; }
  .ded th, .ded td { border: .5pt solid #888; padding: 1.7mm 2mm; vertical-align: top; } .ded th.n { text-align: right; }`,
  `<header><div><b>Suraksha General</b><span>Suraksha General Insurance Co. Ltd.</span></div>
  <span style="text-align:right">Health Claims Department<br>4th Floor, Meridian House, Pune 411001<br>claims@suraksha-general.example</span></header>
  <table class="ref" style="margin-top:6mm">
  <tr><td>Date</td><td>08/12/2026</td></tr>
  <tr><td>Claim number</td><td>${claim.claimNumber}</td></tr>
  <tr><td>Policy number</td><td>${claim.policyNumber}</td></tr>
  <tr><td>Patient</td><td>${claim.patient}</td></tr>
  <tr><td>Hospital</td><td>${claim.hospital}</td></tr>
  <tr><td>Date of admission and discharge</td><td>10/11/2026 to 14/11/2026</td></tr>
  <tr><td>Documents received on</td><td>20/11/2026</td></tr></table>
  <h1>Settlement of your reimbursement claim</h1>
  <p>Dear Policyholder,</p>
  <p>We have processed your claim for total knee replacement (right). The claim has been settled as below.</p>
  <table class="sum"><tr><td>Amount claimed</td><td class="n">₹ ${inr(billTotal)}</td></tr>
  <tr><td>Total deductions</td><td class="n">₹ ${inr(deductedTotal)}</td></tr>
  <tr><td><b>Net amount paid</b></td><td class="n"><b>₹ ${inr(paidTotal)}</b></td></tr></table>
  <h1>Details of deductions</h1>
  <table class="ded"><thead><tr><th>No.</th><th>Particulars</th><th class="n">Deducted (₹)</th><th>Remarks</th><th>Clause</th></tr></thead><tbody>
  ${rows(deductions.map(([what, amount, why, clause], i) => `<tr><td>${i + 1}</td><td style="width:52mm">${what}</td><td class="n">${inr(amount)}</td><td>${why}</td><td>${clause || "-"}</td></tr>`))}
  <tr><td></td><td><b>Total deductions</b></td><td class="n"><b>${inr(deductedTotal)}</b></td><td></td><td></td></tr></tbody></table>
  <p>The net amount has been credited to your registered bank account. If you disagree with this settlement you may write to our Grievance Cell at the address above.</p>
  <p>For Suraksha General Insurance Co. Ltd.<br>Claims Manager, Health</p>`,
);

export const hospitalBill = page(
  "Final inpatient bill",
  `body { font: 9pt/1.4 Arial, sans-serif; }
  header { text-align: center; border: 1pt solid #222; padding: 3mm; } header b { font-size: 14pt; }
  .meta { margin: 3mm 0 4mm; } .meta td { padding: .7mm 1mm; } .meta td:nth-child(odd) { font-weight: 700; width: 30mm; }
  .items th, .items td { border: .5pt solid #777; padding: 1.1mm 1.8mm; } .items th { background: #ececec; text-align: left; } .items th.n { text-align: right; }
  .head td { font-weight: 700; background: #f6f6f6; } .sub td { font-style: italic; }
  .grand td { font-weight: 700; font-size: 10.5pt; border-top: 1.5pt solid #222; }`,
  `<header><b>NIRMALA MULTISPECIALITY HOSPITAL</b><br>Plot 27, Baner Road, Pune 411045<br>FINAL INPATIENT BILL</header>
  <table class="meta"><tr><td>Bill no.</td><td>${claim.billNumber}</td><td>Bill date</td><td>14/11/2026</td></tr>
  <tr><td>Patient</td><td>${claim.patient}</td><td>Age / sex</td><td>64 / F</td></tr>
  <tr><td>Admitted</td><td>10/11/2026</td><td>Discharged</td><td>14/11/2026</td></tr>
  <tr><td>Room</td><td>Single private</td><td>Consultant</td><td>Orthopaedics</td></tr></table>
  <table class="items"><thead><tr><th>Description</th><th class="n">Qty</th><th class="n">Rate (₹)</th><th class="n">Amount (₹)</th></tr></thead><tbody>
  ${rows(
    bill.map(([section, lines]) => {
      const subtotal = lines.reduce((sum, [, q, r]) => sum + q * r, 0);
      return `<tr class="head"><td colspan="4">${section}</td></tr>
      ${rows(lines.map(([what, q, r]) => `<tr><td>${what}</td><td class="n">${q}</td><td class="n">${inr(r)}</td><td class="n">${inr(q * r)}</td></tr>`))}
      <tr class="sub"><td colspan="3">Subtotal, ${section.toLowerCase()}</td><td class="n">${inr(subtotal)}</td></tr>`;
    }),
  )}
  <tr class="grand"><td colspan="3">Gross total</td><td class="n">${inr(billTotal)}</td></tr></tbody></table>
  <p>Paid in full by the patient on 14/11/2026.</p>`,
);

const clauses = [
  [
    "1",
    "Definitions",
    [
      [
        "1.1",
        "Associated Medical Expenses",
        "means nursing charges, operation theatre charges, fees of the surgeon, assistant surgeon, anaesthetist, physician and specialist, and physiotherapy charges incurred during the hospitalisation. Associated Medical Expenses do not include the cost of pharmacy, the cost of implants and medical devices, or the cost of diagnostics.",
      ],
      [
        "1.2",
        "Room Rent",
        "means the amount charged by a hospital for room and boarding, per day of hospitalisation.",
      ],
      [
        "1.3",
        "Reasonable and Customary Charges",
        "means charges that are standard for the hospital concerned and consistent with the prevailing charges in the same geographical area for identical or similar services, taking into account the nature of the illness or injury.",
      ],
      [
        "1.4",
        "Admissible Amount",
        "means the amount payable under this Policy after applying every limit and exclusion and before applying any co-payment.",
      ],
    ],
  ],
  [
    "2",
    "What we cover",
    [
      [
        "2.1",
        "Inpatient care",
        "We will pay the medical expenses of an Insured Person who is hospitalised for at least 24 consecutive hours during the Policy Period, up to the Sum Insured.",
      ],
      [
        "2.2",
        "Joint replacement",
        "Joint replacement surgery is covered up to the Sum Insured after the waiting period in clause 4.2, including the cost of the implant.",
      ],
      [
        "2.3",
        "Before and after hospitalisation",
        "We will pay related medical expenses for 60 days before admission and 90 days after discharge.",
      ],
    ],
  ],
  [
    "3",
    "Limits that apply to a claim",
    [
      [
        "3.1",
        "Room Rent limit",
        "We will pay Room Rent up to the limit per day shown in the Policy Schedule. Any Room Rent above the limit will be borne by the Insured Person.",
      ],
      [
        "3.2",
        "Proportionate deduction",
        "If the Insured Person occupies a room whose Room Rent is above the limit in the Policy Schedule, we will pay the Associated Medical Expenses in the same proportion as the Room Rent limit bears to the actual Room Rent. This proportionate deduction applies only to Associated Medical Expenses.",
      ],
      [
        "3.3",
        "Cataract",
        "Our liability for cataract surgery is limited to ₹40,000 for each eye in a Policy Year.",
      ],
      [
        "3.4",
        "Co-payment",
        "If the Insured Person was aged 61 years or above on the date of first continuous cover under a health insurance policy with us or with any previous insurer, the Insured Person will bear 10% of the Admissible Amount of each claim. This co-payment does not apply if the Insured Person was below 61 years on that date.",
      ],
    ],
  ],
  [
    "4",
    "Waiting periods",
    [
      [
        "4.1",
        "First 30 days",
        "Expenses for any illness within 30 days of the first policy start date are not covered, except claims arising from an accident.",
      ],
      [
        "4.2",
        "Specified procedures",
        "Joint replacement surgery is covered after 24 months of continuous cover. Continuous cover with a previous insurer is counted if the policy was ported to us.",
      ],
    ],
  ],
  [
    "5",
    "What we do not cover",
    [
      [
        "5.1",
        "Cosmetic treatment",
        "Expenses for cosmetic or plastic surgery, unless needed after an accident, burn or cancer.",
      ],
      [
        "5.2",
        "Unproven treatment",
        "Expenses for treatment that lacks significant medical documentation to support its effectiveness.",
      ],
      [
        "5.3",
        "Items not payable",
        "The cost of the items listed in Annexure A. An item that is not listed in Annexure A will not be deducted under this clause.",
      ],
      [
        "5.4",
        "Administrative charges",
        "Registration, admission, record-keeping and other administrative charges of the hospital.",
      ],
    ],
  ],
  [
    "6",
    "How claims are settled",
    [
      [
        "6.1",
        "Submitting a claim",
        "Send the claim form, final bill, discharge summary and reports to us within 30 days of discharge.",
      ],
      [
        "6.2",
        "Time for settlement",
        "We will settle or reject a reimbursement claim within 15 days of receiving the claim. If we are late, we will pay interest at 2% above the bank rate for the period of delay.",
      ],
      [
        "6.3",
        "Reasons for a deduction",
        "If any part of a claim is not paid, we will tell the Insured Person in writing the reason for each amount and the specific clause of this Policy that it is based on.",
      ],
    ],
  ],
  [
    "7",
    "If you have a complaint",
    [
      [
        "7.1",
        "Grievance Cell",
        "Write to our Grievance Cell. We will resolve the complaint within 14 days of receiving it.",
      ],
      [
        "7.2",
        "Insurance Ombudsman",
        "If you are not satisfied with our reply, or do not receive one in time, you may approach the Insurance Ombudsman for your area.",
      ],
    ],
  ],
];

export const policy = page(
  "Family Health Policy",
  `body { font: 9.5pt/1.55 "Segoe UI", Arial, sans-serif; }
  h1 { font-size: 18pt; color: #0f5c63; margin: 0; } h2 { font-size: 12pt; color: #0f5c63; border-bottom: 1pt solid #0f5c63; padding-bottom: 1mm; margin: 7mm 0 3mm; }
  .sched td, .sched th { border: .5pt solid #999; padding: 1.8mm 2.5mm; text-align: left; vertical-align: top; } .sched th { background: #e3eeee; width: 62mm; font-weight: 600; }
  .clause { break-inside: avoid; margin: 0 0 3.2mm; } .break { break-before: page; } li { margin-bottom: .8mm; }`,
  `<p style="margin:0;font-weight:600">Suraksha General Insurance Co. Ltd.</p><h1>Family Health Policy</h1>
  <h2>Policy Schedule</h2>
  <table class="sched">
  <tr><th>Policy number</th><td>${claim.policyNumber}</td></tr>
  <tr><th>Policy period</th><td>01/06/2026 to 31/05/2027</td></tr>
  <tr><th>Insured person</th><td>${claim.patient}</td></tr>
  <tr><th>Date of birth</th><td>14/03/1962</td></tr>
  <tr><th>Sum Insured</th><td>₹5,00,000</td></tr>
  <tr><th>Room Rent limit</th><td>₹5,000 per day</td></tr>
  <tr><th>Co-payment</th><td>10%, if aged 61 or above on the date of first continuous cover (clause 3.4)</td></tr>
  <tr><th>Insured with us since</th><td>01/06/2024, ported from a previous insurer</td></tr>
  <tr><th>First continuous cover</th><td>As per the previous insurer's records</td></tr></table>
  <p>This schedule must be read together with the policy wording that follows.</p>
  <div class="break"></div>
  ${rows(clauses.map(([n, title, items]) => `<h2>${n}. ${title}</h2>${rows(items.map(([id, name, body]) => `<p class="clause"><b>${id} ${name}</b> ${body}</p>`))}`))}
  <h2 class="break">Annexure A: Items not payable</h2>
  <ol><li>Surgical masks and caps</li><li>Crepe bandage</li><li>Underpads and diapers</li><li>Thermometer</li><li>Toiletries and toiletry kits</li><li>Food and beverages for attendants</li><li>Telephone, television and laundry charges</li><li>Slings, belts and braces not needed during hospitalisation</li></ol>`,
);
