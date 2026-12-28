"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Anchor } from "@/domain/claim";
import { useTranslate } from "@/i18n/provider";
import { Marks } from "./marks";
import { PageImage } from "./page-image";
import { useDocument } from "./use-document";

/** A whole document, one page at a time, opened at the first mark. */
export function Pages({
  source,
  name,
  anchors,
  focus,
}: {
  source: string | File;
  name: string;
  anchors: Anchor[];
  focus: Anchor | null;
}) {
  const t = useTranslate();
  const document = useDocument(source);
  const target = focus ?? anchors[0] ?? null;
  // Follows the target, unless the user has turned the page since.
  const [turned, setTurned] = useState<{ from: Anchor | null; page: number }>();
  const page = turned && turned.from === target ? turned.page : (target?.page ?? 1);
  const pageCount = document.type === "pdf" ? document.pdf.numPages : 1;

  // A mark on a page that has not been drawn yet would point at nothing.
  const [drawnPage, setDrawnPage] = useState<number>();
  const onReady = useCallback(() => setDrawnPage(page), [page]);
  const marks = drawnPage === page ? anchors.filter((anchor) => anchor.page === page) : [];

  const scroller = useRef<HTMLDivElement>(null);
  const isTargetShown = marks.length > 0 && target?.page === page;
  useEffect(() => {
    const view = scroller.current;
    if (!view || !target || !isTargetShown) return;
    const middle = (target.box[1] + target.box[3]) / 2;
    view.scrollTo({
      top: middle * view.scrollHeight - view.clientHeight / 2,
      left: target.box[0] * view.scrollWidth - 12,
      behavior: "smooth",
    });
  }, [target, isTargetShown]);

  function turnTo(next: number) {
    setTurned({ from: target, page: next });
    scroller.current?.scrollTo({ top: 0 });
  }

  if (document.type === "loading") {
    return <p className="p-6 text-sm text-ink-soft">{t("viewer.opening")}</p>;
  }
  if (document.type === "failed") {
    return <p className="p-6 text-sm text-red">{t("viewer.failed")}</p>;
  }
  return (
    <>
      <div
        ref={scroller}
        className="min-h-0 flex-1 overflow-auto overscroll-contain bg-paper"
        tabIndex={0}
      >
        <div className="relative min-w-[640px] lg:min-w-0">
          <PageImage
            document={document}
            page={page}
            alt={t("viewer.place", { document: name, page })}
            onReady={onReady}
          />
          <Marks anchors={marks} />
        </div>
      </div>
      {marks.some(({ precision }) => precision === "area") && (
        <p className="border-t border-line bg-marker-soft px-4 py-2 text-sm">{t("viewer.area")}</p>
      )}
      {pageCount > 1 && (
        <div className="flex items-center justify-between border-t border-line px-3 py-1.5 text-sm">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => turnTo(page - 1)}
            className="px-2 py-1 font-semibold disabled:text-line-strong"
          >
            {t("viewer.previous")}
          </button>
          <span className="amount">{t("viewer.pageOf", { page, count: pageCount })}</span>
          <button
            type="button"
            disabled={page >= pageCount}
            onClick={() => turnTo(page + 1)}
            className="px-2 py-1 font-semibold disabled:text-line-strong"
          >
            {t("viewer.next")}
          </button>
        </div>
      )}
    </>
  );
}
