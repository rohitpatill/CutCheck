import "server-only";
import type { Cut, Digest } from "@/domain/digest";
import { formatRupees } from "@/domain/money";
import { STAMP_ORDER } from "@/domain/verdict";
import { en } from "@/i18n/messages/en";
import { describeReason } from "@/i18n/reason";
import { createTranslate } from "@/i18n/translate";
import { NEXT_STEPS } from "./facts";

const t = createTranslate(en);

function explainCut({ id, description, amount, statedReason, reason }: Cut) {
  const said = statedReason ? ` and gave this reason: ${statedReason}` : " and gave no reason";
  return {
    question: `Why was the money for ${description} cut?`,
    reply: {
      can_answer: true,
      answer: `The insurer cut ${formatRupees(amount)} for ${description}${said}. ${describeReason(t, reason)}`,
      cut_ids: [id],
    },
  };
}

/**
 * Good answers about this very claim, built from its findings. Shown as earlier
 * turns of the chat they set the tone and the form, and all they say is true.
 */
export function exampleTurns(digest: Digest) {
  return [
    ...STAMP_ORDER.flatMap((stamp) => {
      const cut = digest.cuts.find((candidate) => candidate.stamp === stamp);
      return cut ? [explainCut(cut)] : [];
    }),
    {
      question: "What do I have to do now?",
      reply: {
        can_answer: true,
        answer: `${NEXT_STEPS.write} ${NEXT_STEPS.wait}`,
        cut_ids: [],
      },
    },
    {
      question: "What if the insurer says no?",
      reply: { can_answer: true, answer: NEXT_STEPS.escalate, cut_ids: [] },
    },
    {
      question: "Will the insurer pay me back?",
      reply: { can_answer: false, answer: "", cut_ids: [] },
    },
  ];
}
