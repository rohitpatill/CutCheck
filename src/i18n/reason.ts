import { formatRupees, type Paise } from "@/domain/money";
import type { Reason } from "@/domain/verdict";
import type { Translate } from "./translate";

const decimal = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
export const formatPercent = (value: number) => decimal.format(value);

/** Puts the reason for a stamp into words, in the reader's language. */
export function describeReason(t: Translate, { code, ...values }: Reason): string {
  const shown = Object.entries(values).map(([name, value]) => {
    if (name === "percent") return [name, formatPercent(value)];
    if (name === "days") return [name, value];
    return [name, formatRupees(value as Paise)];
  });
  return t(`reason.${code}`, Object.fromEntries(shown) as Record<string, string | number>);
}
