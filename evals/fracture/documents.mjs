import { inr, page, rows } from "../../samples/template.mjs";
import { billTotal, deductedTotal, deductions, ledger, paidTotal } from "./claim.mjs";

export const letter = page(
  "Cashless discharge approval",
  `body { font: 9.5pt/1.45 Arial, sans-serif; } h1 { font-size: 12.5pt; margin: 0 0 1mm; }
  .k td { padding: .5mm 0; } .k td:first-child { width: 44mm; font-weight: 700; }
  .d th, .d td { padding: 1.5mm; border: .5pt solid #777; vertical-align: top; } .d th { text-align: left; } .d th.n { text-align: right; }`,
  `<h1>Pinnacle Assurance Health Insurance Co. Ltd.</h1><div>Cashless Desk, Lucknow 226010</div>
  <h1 style="margin-top:5mm">FINAL CASHLESS APPROVAL AND DEDUCTION STATEMENT</h1>
  <table class="k" style="margin:3mm 0"><tr><td>Date</td><td>17-Oct-2026</td></tr><tr><td>Claim number</td><td>PAH/CL/2026/908112</td></tr>
  <tr><td>Policy number</td><td>PA-FLX-5520417</td></tr><tr><td>Patient</td><td>Deepak Verma</td></tr>
  <tr><td>Hospital</td><td>Gomti Trauma and Bone Hospital, Lucknow</td></tr><tr><td>Admission / discharge</td><td>14-Oct-2026 / 17-Oct-2026</td></tr>
  <tr><td>Diagnosis</td><td>Fracture both bones, right forearm (road accident)</td></tr></table>
  <table class="k"><tr><td>Final bill amount</td><td>Rs. ${inr(billTotal)}</td></tr><tr><td>Total deduction</td><td>Rs. ${inr(deductedTotal)}</td></tr>
  <tr><td>Approved and paid to hospital</td><td>Rs. ${inr(paidTotal)}</td></tr></table>
  <table class="d" style="margin-top:4mm"><thead><tr><th>Deduction head</th><th class="n">Bill amount</th><th class="n">Deduction</th><th>Reason for deduction</th></tr></thead><tbody>
  ${rows(deductions.map(([what, billed, cut, why, clause]) => `<tr><td>${what}</td><td class="n">${inr(billed)}</td><td class="n">${inr(cut)}</td><td>${why}${clause ? `. Policy clause ${clause}` : ""}</td></tr>`))}
  <tr><td><b>Total deduction</b></td><td></td><td class="n"><b>${inr(deductedTotal)}</b></td><td></td></tr></tbody></table>
  <p>The deducted amount is to be paid by the patient to the hospital at discharge.</p>`,
);

export const bill = page(
  "Inpatient final bill",
  `body { font: 9.5pt/1.4 "Segoe UI", Arial, sans-serif; } h1 { font-size: 13pt; margin: 0; }
  th, td { padding: 1.2mm 1.5mm; border-bottom: .4pt solid #bbb; } th { text-align: left; border-bottom: 1pt solid #333; } th.n { text-align: right; } .t td { font-weight: 700; border-top: 1pt solid #333; }`,
  `<h1>GOMTI TRAUMA AND BONE HOSPITAL</h1><div>Faizabad Road, Lucknow 226016. Bill GTB/2610/1187</div>
  <p>Patient: Deepak Verma, 47 / M. Admitted 14/10/2026, discharged 17/10/2026. Room: twin sharing.</p>
  <table><thead><tr><th>Date</th><th>Service</th><th class="n">Charges (Rs.)</th></tr></thead><tbody>
  ${rows(ledger.map(([day, what, gross]) => `<tr><td>${day}</td><td>${what}</td><td class="n">${inr(gross)}</td></tr>`))}
  <tr class="t"><td></td><td>Total</td><td class="n">${inr(billTotal)}</td></tr></tbody></table>`,
);

const clause = ([id, name, body]) => `<p><b>${id} ${name}.</b> ${body}</p>`;
export const policy = page(
  "Pinnacle Flexi Health",
  `body { font: 10pt/1.5 Georgia, serif; } h1 { font-size: 15pt; } h2 { font-size: 12pt; margin-top: 6mm; } td { padding: 1mm 0; vertical-align: top; } td:first-child { width: 62mm; }`,
  `<h1>Pinnacle Flexi Health: Schedule</h1>
  <table><tr><td>Insurer</td><td>Pinnacle Assurance Health Insurance Co. Ltd.</td></tr><tr><td>Policy number</td><td>PA-FLX-5520417</td></tr>
  <tr><td>Insured person</td><td>Deepak Verma, born 30/07/1979</td></tr><tr><td>Policy period</td><td>14/03/2026 to 13/03/2027</td></tr>
  <tr><td>Continuously insured with us since</td><td>14/03/2022</td></tr><tr><td>Sum Insured</td><td>Rs. 5,00,000</td></tr>
  <tr><td>Room Rent limit</td><td>Rs. 4,000 per day</td></tr><tr><td>Deductible</td><td>Rs. 10,000 in each Policy Year</td></tr>
  <tr><td>Pre-existing diseases declared</td><td>Type 2 diabetes mellitus</td></tr><tr><td>Claims paid earlier in this Policy Year</td><td>None</td></tr></table>
  <h1 style="margin-top:8mm">Policy Wording</h1>
  <h2>2. Benefits</h2>${rows(
    [
      [
        "2.1",
        "Hospitalisation",
        "We pay the reasonable and customary charges of inpatient treatment, up to the Sum Insured.",
      ],
    ].map(clause),
  )}
  <h2>3. Limits</h2>${rows(
    [
      ["3.1", "Room Rent", "Room Rent is paid up to the limit in the Schedule."],
      ["3.4", "Ambulance", "We pay up to Rs. 2,500 for a road ambulance for each hospitalisation."],
      [
        "3.7",
        "Deductible",
        "You bear the Deductible shown in the Schedule once in each Policy Year, before we pay anything.",
      ],
    ].map(clause),
  )}
  <h2>4. Waiting periods</h2>${rows(
    [
      [
        "4.1",
        "Pre-existing diseases",
        "A pre-existing disease and its complications are covered after 36 months of continuous cover with us. Before that, their treatment is not payable.",
      ],
      [
        "4.2",
        "First 30 days",
        "Illness in the first 30 days of the first policy is not covered. This does not apply to accidents.",
      ],
    ].map(clause),
  )}
  <h2>5. Exclusions</h2>${rows(
    [
      ["5.1", "Hazardous sport", "Injury while taking part in professional or hazardous sport."],
      [
        "5.3",
        "Consumables",
        "Gloves, masks, admission kits and other consumables are not payable. This exclusion does not apply to plaster, splints and dressings used to treat a fracture.",
      ],
    ].map(clause),
  )}
  <h2>6. Claims</h2>${rows(
    [
      [
        "6.2",
        "Reasons",
        "Where an amount is not paid, we will state the items, the reason and the clause.",
      ],
    ].map(clause),
  )}`,
);
