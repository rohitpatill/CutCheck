"use client";

import { useEffect, useRef } from "react";
import { type Anchor, DOCUMENT_KINDS, type DocumentKind } from "@/domain/claim";
import { useIsWide } from "@/components/use-is-wide";
import { useTranslate } from "@/i18n/provider";
import { Pages } from "./pages";
import { type AnchorsByDocument, Proof } from "./proof";

/** A URL for the sample, or the user's own file as it sits in the browser. */
export type DocumentSources = Record<DocumentKind, string | File>;

export type View = { tab: "proof" } | { tab: DocumentKind; focus: Anchor | null };

/** Marks the history entry that the open sheet adds, so that Back closes it. */
const SHEET_ENTRY = "cutcheckSheet";
const hasSheetEntry = () =>
  (window.history.state as Record<string, unknown> | null)?.[SHEET_ENTRY] === true;

/**
 * The documents with their marks. Beside the findings on a laptop. On a phone
 * it is a bar at the bottom that opens over the lower part of the screen, so
 * the findings have the whole screen until the person asks for the pages.
 * The open sheet dims the page and closes with its button, a tap outside,
 * Escape or the Back button.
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
  const isWide = useIsWide();
  const isShown = isWide || isOpen;
  const isSheet = isOpen && !isWide;
  const open = (anchor: Anchor) => onView({ tab: anchor.document, focus: anchor });

  const latestClose = useRef(onClose);
  useEffect(() => {
    latestClose.current = onClose;
  });
  useEffect(() => {
    if (!isSheet) return;
    if (!hasSheetEntry()) window.history.pushState({ [SHEET_ENTRY]: true }, "");
    const onBack = () => latestClose.current();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") window.history.back();
    };
    window.addEventListener("popstate", onBack);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("popstate", onBack);
      window.removeEventListener("keydown", onKey);
    };
  }, [isSheet]);
  // Leaves through the history entry, so that Back does not open the sheet's ghost.
  const close = () => (hasSheetEntry() ? window.history.back() : onClose());

  return (
    <>
      {isSheet && (
        <div
          aria-hidden
          onClick={close}
          className="fade-in fixed inset-0 z-10 touch-none bg-ink/35"
        />
      )}
      <section
        aria-label={t("viewer.label")}
        className="sticky bottom-0 z-20 -mx-4 flex flex-col border-t border-line-strong bg-sheet shadow-[0_-10px_24px_-14px_rgb(20_32_28/0.4)] sm:-mx-6 lg:top-4 lg:bottom-auto lg:mx-0 lg:h-[calc(100svh-2rem)] lg:rounded-md lg:border lg:shadow-none"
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
          {!isShown && (
            // Shows that the bar opens upwards and is not a row of links.
            <button
              type="button"
              onClick={() => onView(view)}
              aria-label={t("viewer.label")}
              title={t("viewer.label")}
              className="grid w-12 shrink-0 place-items-center border-l border-line text-ink-soft lg:hidden"
            >
              <svg viewBox="0 0 20 20" className="size-5 stroke-current" fill="none" aria-hidden>
                <path
                  d="m5 12.5 5-5 5 5"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          )}
          {isOpen && (
            <button
              type="button"
              onClick={close}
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
        {/* On a phone the sheet grows and shrinks; on a laptop these wrappers vanish. */}
        <div
          className={`grid transition-[grid-template-rows] duration-300 ease-out lg:contents ${
            isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
          }`}
        >
          <div className="min-h-0 overflow-hidden lg:contents">
            <div className="flex h-[calc(62svh-3rem)] flex-col lg:contents">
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
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
