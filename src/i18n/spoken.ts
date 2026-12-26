import type { Cut, Digest } from "@/domain/digest";
import { formatRupees, sum } from "@/domain/money";
import { STAMP_ORDER } from "@/domain/verdict";
import { describeReason, formatPercent } from "./reason";
import type { Translate } from "./translate";

const SENTENCE_END = /[.?!।]$/;
const join = (parts: readonly string[]) =>
  parts.map((part) => (SENTENCE_END.test(part) ? part : `${part}.`)).join(" ");

/** One deduction, read out with the words the screen shows. */
export function speakCut(t: Translate, cut: Cut): string {
  return join([
    `${cut.description}, ${formatRupees(cut.amount)}`,
    t(`stamp.${cut.stamp}`),
    describeReason(t, cut.reason),
  ]);
}

/** The whole result: the totals, one example of each kind to question, and the caveats. */
export function speakResult(t: Translate, digest: Digest): string {
  const { claimed, deducted, paid, summary, cuts } = digest;
  const parts: string[] = [];

  if (claimed !== null && deducted !== null && paid !== null) {
    parts.push(
      t("case.paid", {
        claimed: formatRupees(claimed),
        deducted: formatRupees(deducted),
        paid: formatRupees(paid),
      }),
    );
  }
  parts.push(
    summary.contestable > 0
      ? t("case.question", { amount: formatRupees(summary.contestable) })
      : t("case.nothing"),
  );
  for (const stamp of STAMP_ORDER) {
    const amount = sum(cuts.filter((cut) => cut.stamp === stamp).map((cut) => cut.amount));
    if (amount > 0) parts.push(`${t(`stamp.${stamp}`)}: ${formatRupees(amount)}`);
  }
  for (const stamp of ["contradicted", "unexplained"] as const) {
    // Cuts are ranked, so the first of a stamp is the largest.
    const cut = cuts.find((candidate) => candidate.stamp === stamp);
    if (cut) {
      parts.push(`${cut.description}, ${formatRupees(cut.amount)}`, describeReason(t, cut.reason));
    }
  }
  if (summary.contestable > 0 && summary.copayPercent !== null) {
    parts.push(t("case.copay", { percent: formatPercent(summary.copayPercent) }));
  }
  parts.push(t("case.disclaimer"));
  return join(parts);
}
