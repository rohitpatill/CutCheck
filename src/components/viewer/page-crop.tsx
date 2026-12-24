"use client";

import { useCallback, useState } from "react";
import type { Band } from "@/domain/crop";
import { Marks } from "./marks";
import { PageImage, type ReadyDocument } from "./page-image";

const A4_RATIO = 297 / 210;

/** Shows one band of the real page, full width, with its marks. */
export function PageCrop({
  document,
  band,
  alt,
}: {
  document: ReadyDocument;
  band: Band;
  alt: string;
}) {
  const [ratio, setRatio] = useState<number>();
  const onReady = useCallback((drawn: number) => setRatio(drawn), []);
  const height = band.bottom - band.top;

  return (
    <div
      className="relative overflow-hidden bg-sheet"
      style={{ aspectRatio: 1 / (height * (ratio ?? A4_RATIO)) }}
    >
      <div className="absolute inset-x-0" style={{ top: `${(-band.top / height) * 100}%` }}>
        <PageImage document={document} page={band.page} alt={alt} onReady={onReady} />
        {ratio !== undefined && <Marks anchors={band.anchors} />}
      </div>
    </div>
  );
}
