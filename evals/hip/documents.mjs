import { inr, page, rows } from "../../samples/template.mjs";
import { billTotal, deductedTotal, deductions, lines, paidTotal } from "./claim.mjs";

export const letter = page(
  "Claim settlement voucher",
  `body { font: 9.5pt/1.45 Tahoma, Arial, sans-serif; } h1 { font-size: 13pt; margin: 0 0 1mm; color: #23395d; }
  .box { border: .8pt solid #23395d; padding: 3mm; margin: 4mm 0; display: grid; grid-template-columns: 1fr 1fr; gap: 1mm 8mm; }
  th, td { padding: 1.5mm; border-bottom: .4pt solid #aaa; vertical-align: top; } th { text-align: left; background: #dfe6f0; } th.n { text-align: right; }`,
  `<h1>MERIDIAN CARE INSURANCE LTD.</h1><div>Health Claims Processing Centre, Indore 452001</div>
  <div class="box"><div>Voucher date: 02/11/2026</div><div>Claim ID: MCI-R-2610-70455</div>
  <div>Policy: MC/GOLD/118834</div><div>Patient: Harbhajan Gill</div>
  <div>Hospital: Sunrise Orthopaedic Hospital, Indore</div><div>Admission 12/10/2026, discharge 17/10/2026</div>
  <div>Ailment: Fracture neck of femur, left</div><div>Documents received: 22/10/2026</div></div>
  <p>Claimed amount Rs. ${inr(billTotal)} | Deductions Rs. ${inr(deductedTotal)} | Settled amount Rs. ${inr(paidTotal)}</p>
  <table><thead><tr><th>Sr.</th><th>Head of expense</th><th class="n">Billed</th><th class="n">Deducted</th><th>Deduction remarks</th></tr></thead><tbody>
  ${rows(deductions.map(([what, billed, cut, why, clause], i) => `<tr><td>${i + 1}</td><td>${what}</td><td class="n">${inr(billed)}</td><td class="n">${inr(cut)}</td><td>${why}${clause ? ` (Clause ${clause})` : ""}</td></tr>`))}
  <tr><td></td><td><b>Total deductions</b></td><td></td><td class="n"><b>${inr(deductedTotal)}</b></td><td></td></tr></tbody></table>
  <p>The settled amount has been transferred by NEFT. Grievances may be sent to the Grievance Redressal Officer at the above address.</p>`,
);

export const bill = page(
  "Final bill",
  `body { font: 9.5pt/1.4 "Trebuchet MS", sans-serif; } h1 { font-size: 14pt; margin: 0; }
  .m td { padding: .6mm 1mm; } .i th, .i td { border: .5pt solid #888; padding: 1.2mm 1.6mm; } .i th { text-align: left; background: #f0f0f0; } .i th.n { text-align: right; }
  .t td { font-weight: 700; }`,
  `<h1>Sunrise Orthopaedic Hospital</h1><div>A.B. Road, Indore 452010 | Final Bill SOH/IP/2610/3391</div>
  <table class="m" style="margin:4mm 0"><tr><td>Patient</td><td>Harbhajan Gill, 68 / M</td><td>Room</td><td>Single deluxe</td></tr>
  <tr><td>Admitted</td><td>12/10/2026</td><td>Discharged</td><td>17/10/2026</td></tr></table>
  <table class="i"><thead><tr><th>Particulars</th><th class="n">Qty</th><th class="n">Rate</th><th class="n">Amount</th></tr></thead><tbody>
  ${rows(lines.map(([what, quantity, rate]) => `<tr><td>${what}</td><td class="n">${quantity}</td><td class="n">${inr(rate)}</td><td class="n">${inr(quantity * rate)}</td></tr>`))}
  <tr class="t"><td colspan="3">Grand total</td><td class="n">${inr(billTotal)}</td></tr></tbody></table>`,
);

const clause = ([id, name, body]) => `<p><b>${id} ${name}.</b> ${body}</p>`;
export const policy = page(
  "Meridian Care Gold",
  `body { font: 10pt/1.5 Calibri, Arial, sans-serif; } h1 { font-size: 15pt; } h2 { font-size: 12pt; margin-top: 6mm; } td { padding: 1mm 0; vertical-align: top; } td:first-child { width: 58mm; }`,
  `<h1>Meridian Care Gold</h1><h2>Policy Schedule</h2>
  <table><tr><td>Insurer</td><td>Meridian Care Insurance Ltd.</td></tr><tr><td>Policy number</td><td>MC/GOLD/118834</td></tr>
  <tr><td>Insured person</td><td>Harbhajan Gill</td></tr><tr><td>Date of birth</td><td>04/02/1958</td></tr>
  <tr><td>First insured with us on</td><td>01/04/2015</td></tr><tr><td>Policy period</td><td>01/04/2026 to 31/03/2027</td></tr>
  <tr><td>Sum Insured</td><td>Rs. 7,50,000</td></tr><tr><td>Room Rent limit</td><td>Rs. 6,000 per day</td></tr>
  <tr><td>Co-payment</td><td>20% of each claim, only where the insured person was aged 61 years or above on the date first insured with us</td></tr></table>
  <h2>2. Cover</h2>${rows(
    [
      [
        "2.1",
        "Inpatient treatment",
        "We pay for room and nursing, the fees of the surgeon and anaesthetist, blood, oxygen, operation theatre charges, medicines, implants and diagnostic tests during a hospitalisation of 24 hours or more.",
      ],
    ].map(clause),
  )}
  <h2>3. Limits that apply</h2>${rows(
    [
      ["3.1", "Room Rent", "We pay Room Rent up to the limit in the Schedule for each day."],
      [
        "3.2",
        "Higher room",
        "If the room you occupy costs more than your Room Rent limit, we reduce the other expenses of the hospitalisation in the same proportion as the Room Rent charged exceeds the limit. This reduction does not apply to the cost of medicines or to the cost of implants.",
      ],
      [
        "3.5",
        "Co-payment",
        "Where the Schedule shows a Co-payment that applies to you, you bear that percentage of the amount payable.",
      ],
    ].map(clause),
  )}
  <h2>5. Exclusions</h2>${rows(
    [
      ["5.1", "War", "Injury caused by war or nuclear events."],
      ["5.3", "Rest cures", "Admission mainly for rest, observation or nursing care."],
      [
        "5.5",
        "External aids",
        "Walkers, crutches, braces, belts and similar aids that are used outside the hospital.",
      ],
    ].map(clause),
  )}
  <h2>7. Claims</h2>${rows(
    [
      ["7.1", "Time", "We settle a claim within 15 days of receiving the last document."],
      ["7.2", "Deductions", "Every deduction will be explained with the clause relied upon."],
    ].map(clause),
  )}`,
);
