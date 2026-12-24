import { inr, page, rows } from "../../samples/template.mjs";
import { billTotal, deductedTotal, deductions, ledger, paidTotal } from "./claim.mjs";

export const letter = page(
  "Cashless authorisation: final settlement advice",
  `body { font: 9.5pt/1.45 "Segoe UI", Arial, sans-serif; } h1 { font-size: 13pt; margin: 0 0 1mm; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1mm 10mm; margin: 5mm 0; } .grid b { font-weight: 600; }
  th { text-align: left; border-bottom: 1.2pt solid #333; padding: 1.5mm; font-size: 8.5pt; } th.n { text-align: right; }
  td { padding: 1.6mm 1.5mm; border-bottom: .4pt solid #bbb; vertical-align: top; } tfoot td { font-weight: 700; border-top: 1.2pt solid #333; }`,
  `<h1>FINAL SETTLEMENT ADVICE (CASHLESS)</h1><div>Northlight Health Insurance Limited, Claims Hub, Kochi 682016</div>
  <div class="grid"><div><b>CCN:</b> NHI-2609-55018</div><div><b>Advice date:</b> 9 September 2026</div>
  <div><b>Policy:</b> NL/CMP/774201</div><div><b>Member:</b> Imran Qureshi</div>
  <div><b>Provider:</b> Cedar Lane Hospital, Kochi</div><div><b>DOA / DOD:</b> 03-Sep-2026 / 05-Sep-2026</div>
  <div><b>Diagnosis:</b> Dengue fever</div><div><b>Final bill received:</b> 5 September 2026</div></div>
  <table><thead><tr><th>Billing head</th><th class="n">Billed</th><th class="n">Allowed</th><th class="n">Disallowed</th><th>Remarks</th></tr></thead><tbody>
  ${rows(deductions.map(([what, billed, cut, why, clause]) => `<tr><td>${what}</td><td class="n">${inr(billed)}</td><td class="n">${inr(billed - cut)}</td><td class="n">${inr(cut)}</td><td>${why}${clause ? ` [Cl. ${clause}]` : ""}</td></tr>`))}
  </tbody><tfoot><tr><td colspan="3">Total disallowed</td><td class="n">${inr(deductedTotal)}</td><td></td></tr></tfoot></table>
  <p>Hospital bill amount: Rs. ${inr(billTotal)}. Amount settled to provider: Rs. ${inr(paidTotal)}. Disallowed amounts are payable by the member.</p>`,
);

export const bill = page(
  "Inpatient ledger",
  `body { font: 8.5pt/1.35 "Courier New", monospace; } h1 { font-size: 12pt; margin: 0; }
  th { text-align: left; border-top: 1pt dashed #333; border-bottom: 1pt dashed #333; padding: 1mm; } th.n { text-align: right; } td { padding: .7mm 1mm; } .t td { border-top: 1pt dashed #333; font-weight: 700; }`,
  `<h1>CEDAR LANE HOSPITAL</h1><div>M.G. Road, Kochi. INPATIENT LEDGER / TAX INVOICE CLH-88213</div>
  <div>Patient: IMRAN QURESHI (38/M) &nbsp; Adm: 03/09/2026 &nbsp; Dis: 05/09/2026</div><br>
  <table><thead><tr><th>Date</th><th>Particulars</th><th class="n">Gross</th><th class="n">Disc.</th><th class="n">Net</th></tr></thead><tbody>
  ${rows(ledger.map(([day, what, gross, less]) => `<tr><td>${day}</td><td>${what}</td><td class="n">${inr(gross)}</td><td class="n">${inr(less)}</td><td class="n">${inr(gross - less)}</td></tr>`))}
  <tr class="t"><td></td><td>NET BILL AMOUNT</td><td></td><td></td><td class="n">${inr(billTotal)}</td></tr></tbody></table>`,
);

const clause = ([id, name, body]) => `<p><b>${id} ${name}.</b> ${body}</p>`;
export const policy = page(
  "Northlight Complete",
  `body { font: 10pt/1.5 Cambria, Georgia, serif; } h1 { font-size: 16pt; } h2 { font-size: 12pt; margin-top: 7mm; } td { padding: 1.2mm 0; vertical-align: top; } td:first-child { width: 62mm; }`,
  `<h1>Northlight Complete: Certificate of Insurance</h1>
  <table><tr><td>Insurer</td><td>Northlight Health Insurance Limited</td></tr><tr><td>Policy number</td><td>NL/CMP/774201</td></tr>
  <tr><td>Insured</td><td>Imran Qureshi, born 21/06/1988</td></tr><tr><td>Period</td><td>01/01/2026 to 31/12/2026</td></tr>
  <tr><td>First insured with us</td><td>01/01/2021</td></tr><tr><td>Sum Insured</td><td>Rs. 5,00,000</td></tr>
  <tr><td>Room Rent</td><td>Up to 1% of Sum Insured per day</td></tr><tr><td>Co-payment</td><td>20% on every claim</td></tr>
  <tr><td>Optional covers in force</td><td>Consumables Cover (clause 2.4)</td></tr></table>
  <h2>2. Benefits</h2>${rows(
    [
      [
        "2.1",
        "Hospitalisation",
        "We pay reasonable expenses of inpatient treatment of 24 hours or more up to the Sum Insured.",
      ],
      [
        "2.4",
        "Consumables Cover",
        "If this optional cover is shown as in force, we pay for consumables used in treatment, including gloves, personal protective equipment, infusion sets and linen kits, and the exclusion in clause 5.3 does not apply.",
      ],
    ].map(clause),
  )}
  <h2>3. Limits</h2>${rows(
    [
      [
        "3.1",
        "Room Rent",
        "Room Rent is paid up to the limit shown in the Certificate. If you choose a costlier room you pay only the difference in Room Rent. We will not reduce any other hospital charge because of the room you chose.",
      ],
      [
        "3.4",
        "Road ambulance",
        "We pay up to Rs. 2,000 for each hospitalisation for a road ambulance.",
      ],
      [
        "3.5",
        "Co-payment",
        "You bear the percentage shown in the Certificate. It is applied to the amount payable after all other limits and exclusions.",
      ],
    ].map(clause),
  )}
  <h2>5. Exclusions</h2>${rows(
    [
      ["5.1", "Self-inflicted injury", "Treatment of intentional self-injury."],
      [
        "5.3",
        "Consumables",
        "Gloves, personal protective equipment, infusion sets, linen and similar consumables, unless Consumables Cover is in force.",
      ],
      [
        "5.4",
        "Supplements",
        "Dietary supplements bought without a prescription from the treating doctor.",
      ],
    ].map(clause),
  )}
  <h2>6. Claims</h2>${rows(
    [
      [
        "6.1",
        "Telling us",
        "Tell us about an emergency admission within 48 hours. We will not reject or reduce a claim only because we were told late.",
      ],
      [
        "6.4",
        "Settlement",
        "We will give the reason and the clause for every amount we do not pay.",
      ],
    ].map(clause),
  )}`,
);
