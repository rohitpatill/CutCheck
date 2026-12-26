"use client";

import { type Anchor, DOCUMENT_KINDS, type DocumentKind } from "@/domain/claim";
import { useTranslate } from "@/i18n/provider";
import { Pages } from "./pages";
import { type AnchorsByDocument, Proof } from "./proof";

/** A URL for the sample, or the user's own file as it sits in the browser. */
export type DocumentSources = Record<DocumentKind, string | File>;

export type View = { tab: "proof" } | { tab: DocumentKind; focus: Anchor | null };

export function DocumentViewer({
  sources,
  view,
  onView,
  anchors,
  isChecked,
}: {
  sources: DocumentSources;
  view: View;
  onView: (view: View) => void;
  anchors: AnchorsByDocument;
  isChecked: boolean;
}) {
  const t = useTranslate();
  const open = (anchor: Anchor) => onView({ tab: anchor.document, focus: anchor });
  return (
    <section
      aria-label={t("viewer.label")}
      className="sticky bottom-0 -mx-4 flex h-[46svh] flex-col border-t border-line-strong bg-sheet sm:-mx-6 lg:top-4 lg:bottom-auto lg:mx-0 lg:h-[calc(100svh-2rem)] lg:rounded-md lg:border"
    >
      <div
        role="group"
        aria-label={t("viewer.choose")}
        className="flex border-b border-line-strong"
      >
        {(["proof", ...DOCUMENT_KINDS] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            aria-pressed={tab === view.tab}
            onClick={() => onView(tab === "proof" ? { tab } : { tab, focus: null })}
            className={`flex-1 border-b-4 px-2 pt-2.5 pb-1.5 text-sm font-semibold transition-colors ${
              tab === view.tab ? "border-marker" : "border-transparent text-ink-soft hover:text-ink"
            }`}
          >
            {t(`viewer.${tab}`)}
          </button>
        ))}
      </div>
      {view.tab === "proof" ? (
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
