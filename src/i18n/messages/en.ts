/**
 * Every sentence the interface shows, in English. The other languages must have
 * the same keys and the same {placeholders}; the type checker and
 * messages.test.ts enforce it. Words from the user's documents never go here:
 * they are shown as printed, because they are the proof.
 */
export const en = {
  "site.title": "CutCheck: check every deduction from your health claim",
  "site.description":
    "Your insurer paid less than you claimed. CutCheck compares every deduction with your own policy and shows the proof on the page.",
  "site.language": "Language",

  "home.headline": "Your insurer cut your claim. {highlight}",
  "home.highlight": "Check every rupee.",
  "home.intro":
    "CutCheck compares every deduction with your own policy. It shows which cuts the wording backs, which it contradicts, and which your insurer never explained, with the proof marked on the page.",

  "intake.title": "Add your three documents",
  "intake.letter": "Settlement letter",
  "intake.letter.hint": "From your insurer, showing what was deducted",
  "intake.bill": "Hospital bill",
  "intake.bill.hint": "The final bill with every charge listed",
  "intake.policy": "Policy",
  "intake.policy.hint": "The full document, including the schedule page",
  "intake.choose": "Choose file",
  "intake.uploading": "Uploading",
  "intake.reading": "Reading each line",
  "intake.letter.found": "Deductions found: {count}",
  "intake.bill.found": "Charges found: {count}",
  "intake.policy.found": "Passages read: {count}",
  "intake.replace": "Choose another file",
  "intake.remove": "Remove",
  "intake.added": "{count} of 3 documents ready",
  "intake.privacy":
    "PDF, JPG or PNG. Files are sent to Sarvam AI to be read as soon as you choose them, and Sarvam may keep them for up to 45 days. CutCheck keeps no copy.",
  "intake.check": "Check the deductions",
  "intake.sample": "Open a sample claim",
  "intake.change": "Change documents",

  "sample.title": "Sample claim",
  "sample.note": "Sample claim. The people, insurer and hospital are fictional.",
  "sample.own": "Check your own claim",

  "stamp.contradicted": "Contradicted by your policy",
  "stamp.unexplained": "Not explained",
  "stamp.unclear": "Can't tell",
  "stamp.backed": "Backed by your policy",
  "stamp.contradicted.short": "Contradicted",
  "stamp.unexplained.short": "Not explained",
  "stamp.unclear.short": "Can't tell",
  "stamp.backed.short": "Backed",

  "case.title": "Your deductions",
  "case.cut": "{amount} was cut from this claim",
  "case.question": "{amount} of the cuts can be questioned",
  "case.nothing": "Your policy backs these deductions",
  "case.paid": "Claimed {claimed}, cut {deducted}, paid {paid}",
  "case.copay":
    "If your {percent}% co-payment applies, it will also come off any amount you recover.",
  "case.checking":
    "Checking each deduction against your policy. Each stamp appears as soon as it is ready.",
  "case.incomplete": "Some deductions could not be checked. The others are ready.",
  "case.disclaimer": "This shows what your documents say. It is not legal advice.",
  "case.noReason": "No reason given",
  "case.clause": "clause {number}",
  "case.noClause": "no clause given",
  "case.policySays": "Your policy says, page {page}",
  "case.empty":
    "No deduction table was found in this letter. Check that you added the page that lists what was deducted.",

  "reason.room-rent-matches-limit":
    "Your policy pays up to {limit} a day for the room. The room cost {rate} a day for {days} days, so this cut is the difference.",
  "reason.room-rent-over-deducted":
    "Your policy allows a room rent cut, but only of {allowed}. The insurer took more.",
  "reason.proportion-matches":
    "The room was above your limit, so your policy lets the insurer cut these charges in the same proportion. {percent}% of {base} matches the amount taken.",
  "reason.proportion-differs":
    "Your policy allows a cut on these charges, but we work it out as {expected}. Ask the insurer to show its calculation.",
  "reason.proportion-not-allowed-here":
    "Your policy allows a proportionate cut only on certain charges. These charges are not among them.",
  "reason.copay-matches":
    "Your policy asks you to pay {percent}% of the admissible amount, {base}. The figure matches.",
  "reason.copay-over-deducted": "Your co-payment comes to {allowed}. The insurer took more.",
  "reason.limit-matches":
    "Your policy pays up to {limit} for this. The bill was {billed}, so this cut is the difference.",
  "reason.limit-over-deducted":
    "Your policy pays up to {limit} for this. The bill was {billed}, so only {allowed} could be cut. The insurer took more.",
  "reason.limit-differs":
    "Your policy limits this charge, but the amount taken does not match the limit we found. Ask the insurer to show its calculation.",
  "reason.condition-not-in-documents":
    "This cut applies only if a condition is met, and your documents do not say whether it is. Ask the insurer what it relied on.",
  "reason.clause-permits": "Your policy says this kind of charge is not paid.",
  "reason.clause-forbids": "Your policy rules this deduction out.",
  "reason.no-clause-given":
    "The letter does not say which clause this cut is based on. You can ask for the clause and the items it covers.",
  "reason.no-rate-comparison":
    "The insurer says the charge is too high but gives no rates to compare it with. You can ask for them.",
  "reason.figures-missing":
    "Your policy allows this kind of cut, but a figure needed to check the amount could not be read.",
  "reason.wording-uncertain":
    "The policy wording does not settle this clearly enough for us to say.",

  "checks.title": "Do the figures agree?",
  "checks.deductions-add-up": "The deductions add up to the insurer's total",
  "checks.paid-amount-follows": "Claimed minus deducted equals what was paid",
  "checks.bill-lines-add-up": "The bill's charges add up to its total",
  "checks.bill-matches-claim": "The bill matches the amount claimed",
  "checks.match": "Matches",
  "checks.mismatch": "Does not match",
  "checks.missing": "Not known",
  "checks.unread": "Could not be read",
  "checks.against": "{computed}, but {printed} is printed",

  "speech.listen": "Listen",
  "speech.stop": "Stop",
  "speech.pause": "Pause",
  "speech.failed": "The voice is not responding. Try again.",

  "ask.label": "Ask about this claim",
  "ask.submit": "Ask",
  "ask.speak": "Ask by speaking",
  "ask.finish": "Finish speaking",
  "ask.listening": "Speak now",
  "ask.hearing": "Writing down your question",
  "ask.thinking": "Looking for the answer in your claim",
  "ask.example.first": "Which cut should I question first?",
  "ask.example.next": "What should I do next?",
  "ask.proof": "See the proof",
  "ask.note": "Written by AI from this check. Look at the proof before you rely on it.",
  "ask.noAnswer":
    "Your documents and this check do not answer that. Ask about a cut, an amount or your next step.",
  "ask.unheard": "No words were heard. Try again.",
  "ask.noMicrophone":
    "The microphone is not available. Allow it in your browser, or type your question.",
  "ask.failed": "The answer did not arrive. Try again.",
  "letter.title": "Ask the insurer in writing",
  "letter.intro":
    "A letter that asks the insurer to pay, or to give its basis for, each cut you can question. It is drafted from your documents. Read it, add your details and send it yourself.",
  "letter.open": "Draft my letter",
  "letter.english": "English, to send",
  "letter.own": "{language}, to read",
  "letter.copy": "Copy the English letter",
  "letter.copied": "Copied",
  "letter.translating": "Putting the letter into your language",
  "letter.ownNote":
    "This copy is for you to read. Send the English letter. Words printed in your documents are left as they are.",
  "letter.failed": "The copy in your language could not be made. The English letter is complete.",
  "letter.next": "What happens next",
  "letter.reply":
    "The insurer has 14 days to reply. If it gets your letter today, that is by {date}.",
  "letter.ombudsman":
    "If the insurer says no, or does not reply within a month, you can go to the Insurance Ombudsman within one year. It is free and needs no lawyer.",

  "viewer.label": "Your documents",
  "viewer.choose": "Choose a view",
  "viewer.proof": "Proof",
  "viewer.letter": "Letter",
  "viewer.bill": "Bill",
  "viewer.policy": "Policy",
  "viewer.place": "{document}, page {page}",
  "viewer.opening": "Opening the document",
  "viewer.failed": "This document could not be displayed.",
  "viewer.area": "This scan is too unclear to mark the exact line. It is inside the outlined area.",
  "viewer.openPage": "Open page",
  "viewer.close": "Close",
  "viewer.noProof": "Choose a deduction to see where it appears in your documents.",
  "viewer.noClauseFound": "No clause in your policy was found for this deduction.",
  "viewer.previous": "Previous",
  "viewer.next": "Next",
  "viewer.pageOf": "Page {page} of {count}",

  "error.retry": "Try again",
  "error.page": "This page stopped working",
  "error.page.note": "Your documents are not stored, so nothing was saved.",
  "error.notFound": "This page does not exist",
  "error.home": "Go to the start page",
  "error.internal": "Something went wrong on our side. Try again.",
  "error.offline": "You appear to be offline. Check your connection and try again.",
  "error.timeout": "Reading is taking too long. Try again, or use a smaller file.",
  "error.bad_request": "The upload was incomplete. Try again.",
  "error.forbidden": "This request was not allowed.",
  "error.not_found": "This upload has expired. Add the file again.",
  "error.file_too_large": "This file is too big to read. Try a smaller scan.",
  "error.unsupported_file": "Use a PDF, JPG or PNG file.",
  "error.unreadable_document": "This file could not be read. Try a clearer copy.",
  "error.rate_limited": "Too many requests. Wait a little and try again.",
  "error.daily_limit":
    "Today's free checks are used up. They start again at midnight. The sample claim still works.",
  "error.reader_unavailable": "The document reader is not responding. Try again.",
} as const satisfies Record<string, string>;

export type MessageKey = keyof typeof en;
export type Messages = Record<MessageKey, string>;
