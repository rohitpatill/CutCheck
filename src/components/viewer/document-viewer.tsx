"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DocumentSources } from "@/components/case/case-view";
import { type Anchor, DOCUMENT_KINDS, type DocumentKind } from "@/domain/claim";
import { PdfPage } from "./pdf-page";
import { useDocument } from "./use-document";

const TABS: Record<DocumentKind, string> = {
  letter: "Letter",
  bill: "Bill",
  policy: "Policy",
};

const PADDING = 0.006;

export function DocumentViewer({
  sources,
  shown,
  onShow,
  highlight,
}: {
  sources: DocumentSources;
  shown: DocumentKind;
  onShow: (kind: DocumentKind) => void;
  highlight: Anchor | null;
}) {
  return (
    <section
      aria-label="Your documents"
      className="sticky bottom-0 -mx-4 flex h-[46svh] flex-col border-t border-line-strong bg-sheet sm:-mx-6 lg:top-4 lg:bottom-auto lg:mx-0 lg:h-[calc(100svh-2rem)] lg:rounded-md lg:border"
    >
      <div role="group" aria-label="Choose a document" className="flex border-b border-line-strong">
        {DOCUMENT_KINDS.map((kind) => (
          <button
            key={kind}
            type="button"
            aria-pressed={kind === shown}
            onClick={() => onShow(kind)}
            className={`flex-1 border-b-4 px-2 pt-2.5 pb-1.5 text-sm font-semibold transition-colors ${
              kind === shown ? "border-marker" : "border-transparent text-ink-soft hover:text-ink"
            }`}
          >
            {TABS[kind]}
          </button>
        ))}
      </div>
      <Pages key={shown} source={sources[shown]} highlight={highlight} name={TABS[shown]} />
    </section>
  );
}

function Pages({
  source,
  highlight,
  name,
}: {
  source: string | File;
  highlight: Anchor | null;
  name: string;
}) {
  const document = useDocument(source);
  // Follows the highlight, unless the user has turned the page since.
  const [turned, setTurned] = useState<{ from: Anchor | null; page: number }>();
  const page = turned && turned.from === highlight ? turned.page : (highlight?.page ?? 1);
  const pageCount = document.type === "pdf" ? document.pdf.numPages : 1;

  // A mark on a page that has not been drawn yet would point at nothing.
  const [drawnPage, setDrawnPage] = useState<number>();
  const scroller = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLDivElement>(null);
  const isMarkVisible = highlight?.page === page && drawnPage === page;

  const reveal = useCallback(() => {
    const view = scroller.current;
    const box = mark.current;
    if (!view || !box) return;
    view.scrollTo({
      top: box.offsetTop - view.clientHeight / 2 + box.offsetHeight / 2,
      left: box.offsetLeft - 12,
      behavior: "smooth",
    });
  }, []);

  const markDrawn = useCallback(() => setDrawnPage(page), [page]);

  useEffect(reveal, [highlight, isMarkVisible, reveal]);

  if (document.type === "loading") {
    return <p className="p-6 text-sm text-ink-soft">Opening the {name.toLowerCase()}</p>;
  }
  if (document.type === "failed") {
    return <p className="p-6 text-sm text-red">This document could not be displayed.</p>;
  }

  return (
    <>
      <div ref={scroller} className="relative min-h-0 flex-1 overflow-auto bg-paper" tabIndex={0}>
        <div className="relative min-w-[640px] lg:min-w-0">
          {document.type === "pdf" ? (
            <PdfPage pdf={document.pdf} page={page} onReady={markDrawn} />
          ) : (
            // A local object URL cannot go through the image optimiser.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={document.url} alt={name} className="block w-full" onLoad={markDrawn} />
          )}
          {highlight && isMarkVisible && (
            <div
              ref={mark}
              className={`pointer-events-none absolute mix-blend-multiply ${
                highlight.precision === "exact" ? "bg-marker" : "border-4 border-marker"
              }`}
              style={{
                left: `${(highlight.box[0] - PADDING) * 100}%`,
                top: `${(highlight.box[1] - PADDING) * 100}%`,
                width: `${(highlight.box[2] - highlight.box[0] + PADDING * 2) * 100}%`,
                height: `${(highlight.box[3] - highlight.box[1] + PADDING * 2) * 100}%`,
              }}
            />
          )}
        </div>
      </div>
      {highlight?.precision === "area" && isMarkVisible && (
        <p className="border-t border-line bg-marker-soft px-4 py-2 text-sm">
          This scan is too unclear to mark the exact line. It is inside the outlined area.
        </p>
      )}
      {pageCount > 1 && (
        <div className="flex items-center justify-between border-t border-line px-3 py-1.5 text-sm">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setTurned({ from: highlight, page: page - 1 })}
            className="px-2 py-1 font-semibold disabled:text-line-strong"
          >
            Previous
          </button>
          <span className="amount">
            Page {page} of {pageCount}
          </span>
          <button
            type="button"
            disabled={page >= pageCount}
            onClick={() => setTurned({ from: highlight, page: page + 1 })}
            className="px-2 py-1 font-semibold disabled:text-line-strong"
          >
            Next
          </button>
        </div>
      )}
    </>
  );
}
