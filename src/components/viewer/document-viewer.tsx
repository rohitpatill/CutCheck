"use client";

import { type Anchor, DOCUMENT_KINDS, type DocumentKind } from "@/domain/claim";
import { useIsWide } from "@/components/use-is-wide";
import { useTranslate } from "@/i18n/provider";
import { Pages } from "./pages";
import { type AnchorsByDocument, Proof } from "./proof";

/** A URL for the sample, or the user's own file as it sits in the browser. */
export type DocumentSources = Record<DocumentKind, string | File>;

export type View = { tab: "proof" } | { tab: DocumentKind; focus: Anchor | null };

/**
 * The documents with their marks. Beside the findings on a laptop. On a phone
 * it is a bar at the bottom that opens over the lower part of the screen, so
 * the findings have the whole screen until the person asks for the pages.
 */
export function DocumentViewer({
  sources,
  view,
  onView,
  anchors,
  isChecked,
  isOpen,
  onClose,
}: {
  sources: DocumentSources;
  view: View;
  onView: (view: View) => void;
  anchors: AnchorsByDocument;
  isChecked: boolean;
  /** Only matters on a phone. */
  isOpen: boolean;
  onClose: () => void;
}) {
  const t = useTranslate();
  const isShown = useIsWide() || isOpen;
  const open = (anchor: Anchor) => onView({ tab: anchor.document, focus: anchor });
  return (
    <section
      aria-label={t("viewer.label")}
      className={`sticky bottom-0 -mx-4 flex flex-col border-t border-line-strong bg-sheet shadow-[0_-10px_24px_-14px_rgb(20_32_28/0.4)] sm:-mx-6 lg:top-4 lg:bottom-auto lg:mx-0 lg:h-[calc(100svh-2rem)] lg:rounded-md lg:border lg:shadow-none ${
        isOpen ? "h-[62svh]" : ""
      }`}
    >
      <div
        role="group"
        aria-label={t("viewer.choose")}
        className={`flex ${isShown ? "border-b border-line-strong" : ""}`}
      >
        {(["proof", ...DOCUMENT_KINDS] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            aria-pressed={isShown && tab === view.tab}
            onClick={() => onView(tab === "proof" ? { tab } : { tab, focus: null })}
            className={`min-h-12 flex-1 border-b-4 px-2 pt-2.5 pb-1.5 text-sm font-semibold transition-colors ${
              isShown && tab === view.tab
                ? "border-marker"
                : "border-transparent text-ink-soft hover:text-ink"
            }`}
          >
            {t(`viewer.${tab}`)}
          </button>
        ))}
        {isOpen && (
          <button
            type="button"
            onClick={onClose}
            aria-label={t("viewer.close")}
            title={t("viewer.close")}
            className="grid w-12 shrink-0 place-items-center border-l border-line lg:hidden"
          >
            <svg viewBox="0 0 20 20" className="size-5 stroke-current" fill="none" aria-hidden>
              <path d="m5 5 10 10M15 5 5 15" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        )}
      </div>
      {!isShown ? null : view.tab === "proof" ? (
        <Proof sources={sources} anchors={anchors} isChecked={isChecked} onOpen={open} />
      ) : (
        <Pages
          key={view.tab}
          source={sources[view.tab]}
          name={t(`viewer.${view.tab}`)}
          anchors={anchors[view.tab]}
          focus={view.focus}
        />
      )}
    </section>
  );
}
