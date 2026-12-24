import type { Claim } from "@/domain/claim";
import { formatRupees, sum } from "@/domain/money";
import { type Finding, STAMP_ORDER } from "@/domain/verdict";
import { en } from "@/i18n/en";
import { STAMP_STYLES } from "./stamp";

/** How the whole deducted amount divides between the four stamps. */
export function Breakdown({ claim, findings }: { claim: Claim; findings: readonly Finding[] }) {
  const amounts = new Map(claim.letter.deductions.map(({ id, amount }) => [id, amount]));
  const parts = STAMP_ORDER.map((stamp) => ({
    stamp,
    amount: sum(
      findings.filter((f) => f.stamp === stamp).flatMap((f) => amounts.get(f.deductionId) ?? []),
    ),
  })).filter(({ amount }) => amount > 0);

  return (
    <div className="mt-6">
      <div className="flex h-3 gap-0.5" aria-hidden>
        {parts.map(({ stamp, amount }) => (
          <div key={stamp} className={STAMP_STYLES[stamp].fill} style={{ flexGrow: amount }} />
        ))}
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 sm:grid-cols-4 gap-y-3 text-sm">
        {parts.map(({ stamp, amount }) => (
          <div key={stamp}>
            <dt className="flex items-baseline gap-1.5 leading-snug">
              <span className={`size-2.5 shrink-0 ${STAMP_STYLES[stamp].fill}`} aria-hidden />
              {en.stampsShort[stamp]}
            </dt>
            <dd className="amount text-lg font-bold">{formatRupees(amount)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
