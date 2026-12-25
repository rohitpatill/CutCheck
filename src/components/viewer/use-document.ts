"use client";

import type { PDFDocumentProxy } from "pdfjs-dist";
import { useEffect, useState } from "react";

export type LoadedDocument =
  | { type: "loading" }
  | { type: "failed" }
  | { type: "pdf"; pdf: PDFDocumentProxy }
  | { type: "image"; url: string };

/** Decoders and fonts copied from the package by scripts/copy-pdfjs.mjs. */
const ASSETS = {
  wasmUrl: "/pdfjs/wasm/",
  standardFontDataUrl: "/pdfjs/standard_fonts/",
  cMapUrl: "/pdfjs/cmaps/",
  iccUrl: "/pdfjs/iccs/",
};

let worker: Promise<typeof import("pdfjs-dist")> | undefined;

/** pdf.js is large, so it is fetched only when a document is first shown. */
function loadPdfJs() {
  worker ??= import("pdfjs-dist").then((pdfjs) => {
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/build/pdf.worker.min.mjs",
      import.meta.url,
    ).toString();
    return pdfjs;
  });
  return worker;
}

export function useDocument(source: string | File): LoadedDocument {
  const [entry, setEntry] = useState<{ source: string | File; document: LoadedDocument }>();

  useEffect(() => {
    let isCurrent = true;
    const cleanups: (() => void)[] = [];
    const settle = (document: LoadedDocument) => {
      if (isCurrent) setEntry({ source, document });
    };

    async function load() {
      if (source instanceof File) {
        const magic = new Uint8Array(await source.slice(0, 5).arrayBuffer());
        if (String.fromCharCode(...magic) !== "%PDF-") {
          const url = URL.createObjectURL(source);
          cleanups.push(() => URL.revokeObjectURL(url));
          return settle({ type: "image", url });
        }
      }
      const pdfjs = await loadPdfJs();
      const task = pdfjs.getDocument({
        ...ASSETS,
        ...(source instanceof File ? { data: await source.arrayBuffer() } : { url: source }),
      });
      cleanups.push(() => void task.destroy());
      if (!isCurrent) return void task.destroy();
      settle({ type: "pdf", pdf: await task.promise });
    }

    load().catch(() => settle({ type: "failed" }));
    return () => {
      isCurrent = false;
      cleanups.forEach((cleanup) => cleanup());
    };
  }, [source]);

  return entry?.source === source ? entry.document : { type: "loading" };
}
