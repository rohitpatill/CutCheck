/**
 * The sample claim's policy with its deciding clauses buried in a long
 * document: an information sheet and a list of procedures in front, twenty
 * sections of general conditions behind. The clauses and the schedule are the
 * sample's own, so the nine stamps must come out the same.
 */
import { policy } from "../../samples/documents.mjs";
import { rows } from "../../samples/template.mjs";

const PROCEDURES = [
  "Excision of cyst",
  "Incision and drainage of abscess",
  "Removal of foreign body",
  "Biopsy",
  "Suturing of laceration",
  "Aspiration of fluid",
  "Cauterisation of lesion",
  "Injection of steroid",
  "Closed reduction of fracture",
  "Removal of implant",
  "Release of contracture",
  "Debridement of wound",
  "Repair of tendon",
  "Dilatation of stricture",
  "Endoscopic examination",
  "Laser treatment",
  "Skin grafting",
  "Ligation of vessel",
  "Division of adhesions",
  "Manipulation under anaesthesia",
  "Radiofrequency ablation",
  "Cryotherapy",
  "Insertion of drain",
  "Change of dressing under anaesthesia",
  "Excision of scar",
  "Curettage",
  "Reconstruction with local flap",
  "Decompression of nerve",
  "Arthroscopic lavage",
  "Removal of calculus",
];
const SITES = [
  "scalp",
  "forehead",
  "eyelid",
  "ear",
  "nose",
  "lip",
  "tongue",
  "neck",
  "shoulder",
  "upper arm",
  "elbow",
  "forearm",
  "wrist",
  "hand",
  "finger",
  "chest wall",
  "breast",
  "back",
  "abdominal wall",
  "groin",
  "hip",
  "thigh",
  "knee",
  "leg",
  "ankle",
  "foot",
  "toe",
  "oral cavity",
  "nasal cavity",
  "external ear canal",
  "axilla",
  "buttock",
  "perineum",
  "umbilicus",
];

const SECTIONS = [
  "Duties of the Insured Person",
  "Disclosure of information",
  "Renewal of the Policy",
  "Portability",
  "Migration",
  "Cancellation",
  "Free look period",
  "Payment of premium",
  "Nomination",
  "Fraud",
  "Multiple policies",
  "Territorial limits",
  "Notices",
  "Arbitration",
  "Records to be kept",
  "Change of address",
  "Withdrawal of the product",
  "Revision of terms",
  "Moratorium period",
  "Electronic transactions",
  "Assignment",
  "Currency of payment",
  "Governing law",
  "Entire contract",
];
const CONDITIONS = [
  (topic) =>
    `This section on ${topic} forms part of the Policy and must be read with the Policy Schedule and every endorsement issued by us in writing.`,
  (topic) =>
    `Where ${topic} requires an action by the Policyholder, the action must be completed in writing and sent to our registered office or to the branch that issued the Policy.`,
  (topic) =>
    `We will acknowledge any request that concerns ${topic} within seven working days, and we will record the date on which the request was received.`,
  (topic) =>
    `Nothing in this section on ${topic} takes away a right that the Policyholder has under the regulations in force on the date of the request.`,
  (topic) =>
    `If a request about ${topic} is incomplete, we will ask once for the missing details. The time allowed to us starts again when those details are received.`,
  (topic) =>
    `A decision taken by us on ${topic} will be sent to the Policyholder by post or by electronic mail at the address shown in our records.`,
  (topic) =>
    `Any change agreed under this section on ${topic} takes effect from the date written on the endorsement and not from an earlier date.`,
  (topic) =>
    `The Policyholder may ask our Grievance Cell to look again at a decision on ${topic} in the manner described in the section on complaints.`,
];
const DEFINITIONS = [
  [
    "Hospital",
    "any institution established for in-patient care and day care treatment of illness or injury, registered with the local authorities and under the supervision of a registered Medical Practitioner",
  ],
  [
    "Intensive Care Unit",
    "an identified section of a Hospital under the constant supervision of a dedicated Medical Practitioner, equipped for the continuous monitoring of patients in a critical condition",
  ],
  [
    "Medical Practitioner",
    "a person who holds a valid registration from the medical council of any state of India and is acting within the scope of that registration",
  ],
  [
    "Co-payment",
    "a cost sharing requirement under the Policy by which the Insured Person bears a stated percentage of the Admissible Amount of a claim",
  ],
  [
    "Reasonable and Customary Charges",
    "the charges for services or supplies which are the standard charges for the specific provider and consistent with the prevailing charges in the geographical area for identical or similar services",
  ],
  [
    "Pre-existing Disease",
    "any condition, ailment or injury that was diagnosed by a physician within 36 months before the first Policy issued by us, or for which medical advice or treatment was received in that period",
  ],
  [
    "Day Care Treatment",
    "medical treatment or a surgical procedure which is undertaken under general or local anaesthesia in a Hospital in less than 24 hours because of technological advancement",
  ],
  [
    "Admissible Amount",
    "the part of a claim that is payable under the Policy after the limits and exclusions of the Policy have been applied",
  ],
  [
    "Policy Year",
    "a period of twelve months beginning from the date of commencement of the Policy and ending on the last day of that period",
  ],
  [
    "Grace Period",
    "the time immediately following the premium due date during which a payment can be made to renew the Policy without loss of continuity benefits",
  ],
];

const informationSheet = `<h2>Customer Information Sheet</h2>
<p>This sheet is a summary for your convenience. The Policy wording that follows it is the contract.</p>
<table class="sched">${rows(
  [
    ["Name of the product", "Family Health Policy"],
    ["Type of product", "Indemnity health insurance for individuals and families"],
    [
      "What is covered",
      "In-patient treatment, day care procedures listed in this document, and medical expenses before and after hospitalisation",
    ],
    [
      "What is not covered",
      "Cosmetic treatment, unproven treatment, the items in Annexure A and hospital administrative charges",
    ],
    [
      "Waiting periods",
      "Thirty days for illness, and longer periods for the treatments named in the Policy wording",
    ],
    ["Limits", "The limits in the Policy Schedule and in section 3 of the Policy wording"],
    [
      "How to claim",
      "Send the claim documents to us within thirty days of discharge from the Hospital",
    ],
    [
      "Complaints",
      "Write to our Grievance Cell first, and then to the Insurance Ombudsman for your area",
    ],
    [
      "Renewal",
      "The Policy can be renewed for life on payment of the premium that applies on the renewal date",
    ],
    [
      "Free look",
      "The Policy can be returned within thirty days of receiving it if its terms are not acceptable",
    ],
  ].map(([name, value]) => `<tr><th>${name}</th><td>${value}</td></tr>`),
)}</table>
<h2 class="break">List of Day Care Procedures</h2>
<p>The procedures in this list are covered as day care treatment when carried out in a Hospital.</p>
<ol>${rows(PROCEDURES.flatMap((procedure) => SITES.map((site) => `<li>${procedure}: ${site}</li>`)))}</ol>
<div class="break"></div>`;

const conditions = `<h2 class="break">8. Other definitions</h2>${rows(
  DEFINITIONS.map(
    ([term, meaning], index) =>
      `<p class="clause"><b>8.${index + 1}</b> ${term} means ${meaning}.</p>`,
  ),
)}${rows(
  SECTIONS.map((title, index) => {
    const number = index + 9;
    const topic = title.toLowerCase();
    return `<h2>${number}. ${title}</h2>${rows(
      CONDITIONS.map(
        (sentence, item) => `<p class="clause"><b>${number}.${item + 1}</b> ${sentence(topic)}</p>`,
      ),
    )}`;
  }),
)}`;

const SCHEDULE_END = '<div class="break"></div>';
const ANNEXURE = '<h2 class="break">Annexure A';
if (!policy.includes(SCHEDULE_END) || !policy.includes(ANNEXURE)) {
  throw new Error("The sample policy has changed shape. Update evals/long/policy.mjs.");
}
export const longPolicy = policy
  .replace(SCHEDULE_END, `${SCHEDULE_END}${informationSheet}`)
  .replace(ANNEXURE, `${conditions}${ANNEXURE}`);
