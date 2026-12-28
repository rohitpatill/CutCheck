"use client";

import { useCallback, useState } from "react";
import type { Band } from "@/domain/crop";
import { Marks } from "./marks";
import { PageImage, type ReadyDocument } from "./page-image";

const A4_RATIO = 297 / 210;

/** Side room kept around the marks when a strip is fitted to them. */
const SIDE = 0.02;

/**
 * Shows one band of the real page, full width, with its marks. On a narrow
 * screen `fitMarks` leaves out the page's side margins, so the marked words
 * fill the width and nobody has to scroll sideways to read them.
 */
export function PageCrop({
  document,
  band,
  alt,
  fitMarks = false,
}: {
  document: ReadyDocument;
  band: Band;
  alt: string;
  fitMarks?: boolean;
}) {
  const [ratio, setRatio] = useState<number>();
  const onReady = useCallback((drawn: number) => setRatio(drawn), []);
  const height = band.bottom - band.top;
  const left = fitMarks
    ? Math.max(0, Math.min(...band.anchors.map(({ box }) => box[0])) - SIDE)
    : 0;
  const right = fitMarks
    ? Math.min(1, Math.max(...band.anchors.map(({ box }) => box[2])) + SIDE)
    : 1;
  const width = right - left;

  return (
    <div
      className="relative overflow-hidden bg-sheet"
      style={{ aspectRatio: width / (height * (ratio ?? A4_RATIO)) }}
    >
      <div
        className="absolute"
        style={{
          top: `${(-band.top / height) * 100}%`,
          left: `${(-left / width) * 100}%`,
          width: `${100 / width}%`,
        }}
      >
        <PageImage document={document} page={band.page} alt={alt} onReady={onReady} />
        {ratio !== undefined && <Marks anchors={band.anchors} />}
      </div>
      {/* A strip starts and ends in the middle of the page, often through a
          line of print. The edges fade, so that a cut line reads as "the page
          goes on" and not as a fault. */}
      {band.top > 0 && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-2.5 bg-linear-to-b from-sheet to-sheet/0"
        />
      )}
      {band.bottom < 1 && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-2.5 bg-linear-to-t from-sheet to-sheet/0"
        />
      )}
    </div>
  );
}
