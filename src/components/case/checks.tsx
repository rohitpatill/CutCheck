import { formatRupees } from "@/domain/money";
import type { Check } from "@/domain/reconcile";
import { useTranslate } from "@/i18n/provider";
import type { Translate } from "@/i18n/translate";

function detail(t: Translate, check: Check): string {
  if (check.printed === null || check.computed === null) return t("checks.unread");
  if (check.status === "match") return formatRupees(check.printed);
  return t("checks.against", {
    computed: formatRupees(check.computed),
    printed: formatRupees(check.printed),
  });
}

const MARKS = {
  match: { symbol: "✓", className: "text-green" },
  mismatch: { symbol: "✕", className: "text-red" },
  missing: { symbol: "?", className: "text-ochre" },
} as const;

export function Checks({ checks }: { checks: readonly Check[] }) {
  const t = useTranslate();
  return (
    <section className="mt-10" aria-labelledby="checks">
      <h2 id="checks" className="text-lg font-bold">
        {t("checks.title")}
      </h2>
      <ul className="mt-2 text-sm">
        {checks.map((check) => {
          const mark = MARKS[check.status];
          return (
            <li
              key={check.id}
              className="flex flex-wrap items-baseline gap-x-3 border-b border-line py-2"
            >
              <span className={`w-4 font-bold ${mark.className}`} aria-hidden>
                {mark.symbol}
              </span>
              <span className="sr-only">{t(`checks.${check.status}`)}:</span>
              <span className="min-w-0 flex-1">{t(`checks.${check.id}`)}</span>
              <span
                className={`amount ${check.status === "match" ? "text-ink-soft" : mark.className}`}
              >
                {detail(t, check)}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
