"use client";

import type { Stamp as StampName } from "@/domain/verdict";
import { useLanguage } from "@/i18n/provider";

export const STAMP_STYLES: Record<StampName, { symbol: string; text: string; fill: string }> = {
  contradicted: { symbol: "✕", text: "text-red border-red", fill: "bg-red" },
  unexplained: { symbol: "?", text: "text-ochre border-ochre", fill: "bg-ochre" },
  unclear: { symbol: "–", text: "text-ink-soft border-ink-soft", fill: "bg-line-strong" },
  backed: { symbol: "✓", text: "text-green border-green", fill: "bg-green" },
};

export function Stamp({ stamp }: { stamp: StampName }) {
  const { locale, t } = useLanguage();
  const style = STAMP_STYLES[stamp];
  return (
    <span
      lang={`${locale}-IN`}
      className={`inline-flex items-center gap-1.5 rounded-sm border-2 bg-sheet px-2 py-0.5 text-xs font-bold ${style.text}`}
    >
      <span aria-hidden>{style.symbol}</span>
      {t(`stamp.${stamp}`)}
    </span>
  );
}
