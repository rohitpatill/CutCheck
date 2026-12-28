import { inr, page, rows } from "../../samples/template.mjs";
import { billTotal, deductedTotal, deductions, ledger, paidTotal } from "./claim.mjs";

export const letter = page(
  "Claim payment advice",
  `body { font: 10pt/1.5 Georgia, serif; } h1 { font: 700 13pt Arial, sans-serif; margin: 0 0 2mm; }
  .ref td { padding: .5mm 0; } .ref td:first-child { width: 48mm; color: #444; }
  .d th, .d td { border: .5pt solid #666; padding: 1.6mm 2mm; vertical-align: top; } .d th { background: #eee; text-align: left; } .d th.n { text-align: right; }`,
  `<h1>Harbour Health Insurance Company Limited</h1><div>Reimbursement Claims, 2nd Floor, Quay Towers, Visakhapatnam 530002</div>
  <table class="ref" style="margin:5mm 0"><tr><td>Advice date</td><td>6 October 2026</td></tr>
  <tr><td>Claim reference</td><td>HHI/RC/26/441907</td></tr><tr><td>Policy number</td><td>HH-SEC-3310288</td></tr>
  <tr><td>Insured person</td><td>Lakshmi Narayanan</td></tr><tr><td>Hospital</td><td>Clearview Eye Centre, Visakhapatnam</td></tr>
  <tr><td>Treatment</td><td>Cataract surgery, right eye (day care), 20 September 2026</td></tr>
  <tr><td>Claim papers received</td><td>24 September 2026</td></tr></table>
  <p>Dear Customer, your claim has been assessed. Amount claimed: Rs. ${inr(billTotal)}. Amount not payable: Rs. ${inr(deductedTotal)}. Amount paid to your bank account: Rs. ${inr(paidTotal)}.</p>
  <table class="d"><thead><tr><th>Item</th><th class="n">Claimed (Rs.)</th><th class="n">Not paid (Rs.)</th><th>Reason</th><th>Policy clause</th></tr></thead><tbody>
  ${rows(deductions.map(([what, billed, cut, why, clause]) => `<tr><td>${what}</td><td class="n">${inr(billed)}</td><td class="n">${inr(cut)}</td><td>${why}</td><td>${clause || "-"}</td></tr>`))}
  <tr><td><b>Total not paid</b></td><td></td><td class="n"><b>${inr(deductedTotal)}</b></td><td></td><td></td></tr></tbody></table>
  <p>If you are not satisfied, you may write to the Grievance Officer at the address above.</p>`,
);

export const bill = page(
  "Day care bill",
  `body { font: 9.5pt/1.4 Verdana, sans-serif; } h1 { font-size: 13pt; margin: 0; text-align: center; }
  .m td { padding: .6mm 1mm; } th, .i td { border-bottom: .5pt solid #999; padding: 1.3mm 1.5mm; } th { text-align: left; } th.n { text-align: right; }
  .t td { font-weight: 700; border-top: 1.2pt solid #222; }`,
  `<h1>CLEARVIEW EYE CENTRE</h1><div style="text-align:center">Beach Road, Visakhapatnam 530017. Bill no. CEC/26/09/0718</div>
  <table class="m" style="margin:4mm 0"><tr><td>Patient</td><td>Lakshmi Narayanan, 66 / F</td><td>Admitted</td><td>20/09/2026</td></tr>
  <tr><td>Procedure</td><td>Phacoemulsification with IOL, right eye</td><td>Discharged</td><td>20/09/2026</td></tr></table>
  <table class="i"><thead><tr><th>Date</th><th>Description</th><th class="n">Amount (Rs.)</th></tr></thead><tbody>
  ${rows(ledger.map(([day, what, gross]) => `<tr><td>${day}</td><td>${what}</td><td class="n">${inr(gross)}</td></tr>`))}
  <tr class="t"><td></td><td>TOTAL BILL AMOUNT</td><td class="n">${inr(billTotal)}</td></tr></tbody></table>`,
);

const clause = ([id, name, body]) => `<p><b>${id} ${name}.</b> ${body}</p>`;
export const policy = page(
  "Harbour Health Secure",
  `body { font: 10pt/1.5 "Times New Roman", serif; } h1 { font-size: 15pt; } h2 { font-size: 12pt; margin-top: 6mm; } td { padding: 1mm 0; vertical-align: top; } td:first-child { width: 60mm; }`,
  `<h1>Harbour Health Secure: Policy Schedule and Wording</h1>
  <table><tr><td>Insurer</td><td>Harbour Health Insurance Company Limited</td></tr><tr><td>Policy number</td><td>HH-SEC-3310288</td></tr>
  <tr><td>Insured person</td><td>Lakshmi Narayanan, born 11/03/1960</td></tr><tr><td>Policy period</td><td>01/04/2026 to 31/03/2027</td></tr>
  <tr><td>First insured with us</td><td>01/04/2019</td></tr><tr><td>Sum Insured</td><td>Rs. 3,00,000</td></tr>
  <tr><td>Room Rent limit</td><td>Rs. 4,000 per day</td></tr><tr><td>Co-payment</td><td>10% on every claim</td></tr></table>
  <h2>2. What we pay</h2>${rows(
    [
      [
        "2.1",
        "Hospitalisation",
        "We pay the medical expenses of treatment in a Hospital as an inpatient, or as a day care procedure, up to the Sum Insured.",
      ],
      [
        "2.3",
        "Before admission",
        "We pay medical expenses for the same illness incurred in the 30 days before the date of admission. Expenses incurred earlier than that are not payable.",
      ],
      [
        "2.4",
        "After discharge",
        "We pay medical expenses for the same illness incurred in the 60 days after discharge.",
      ],
    ].map(clause),
  )}
  <h2>3. Limits</h2>${rows(
    [
      ["3.1", "Room Rent", "Room Rent is paid up to the limit shown in the Schedule."],
      [
        "3.3",
        "Cataract",
        "For cataract surgery we pay up to Rs. 40,000 for each eye. This limit includes the surgeon, the lens, the operation theatre and anaesthesia.",
      ],
      [
        "3.6",
        "Co-payment",
        "You bear the Co-payment percentage shown in the Schedule. It is worked out on the amount that is payable after every other limit and exclusion of this Policy has been applied.",
      ],
    ].map(clause),
  )}
  <h2>5. What we do not pay</h2>${rows(
    [
      ["5.1", "Cosmetic treatment", "Treatment to change appearance."],
      ["5.2", "Administrative charges", "Registration, admission and file charges."],
      ["5.3", "Spectacles", "Spectacles, contact lenses and hearing aids."],
      [
        "5.4",
        "Food for others",
        "Food and drink for attendants and visitors. The patient's own diet in hospital is payable.",
      ],
    ].map(clause),
  )}
  <h2>6. Claims</h2>${rows(
    [
      ["6.1", "Papers", "Send us the claim papers within 30 days of discharge."],
      [
        "6.3",
        "Reasons",
        "If we do not pay any part of a claim, we will tell you the amount, the reason and the clause of this Policy that applies.",
      ],
    ].map(clause),
  )}`,
);
