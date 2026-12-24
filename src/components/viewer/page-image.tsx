"use client";

import type { LoadedDocument } from "./use-document";
import { PdfPage } from "./pdf-page";

export type ReadyDocument = Extract<LoadedDocument, { type: "pdf" | "image" }>;

/** One page of a document, whether it arrived as a PDF or a photo. */
export function PageImage({
  document,
  page,
  alt,
  onReady,
}: {
  document: ReadyDocument;
  page: number;
  alt: string;
  /** Reports the page's height divided by its width once it is drawn. */
  onReady: (ratio: number) => void;
}) {
  if (document.type === "pdf") {
    return <PdfPage pdf={document.pdf} page={page} label={alt} onReady={onReady} />;
  }
  return (
    // A local object URL cannot go through the image optimiser.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={document.url}
      alt={alt}
      className="block w-full"
      onLoad={({ currentTarget: { naturalWidth, naturalHeight } }) =>
        onReady(naturalHeight / naturalWidth)
      }
    />
  );
}
