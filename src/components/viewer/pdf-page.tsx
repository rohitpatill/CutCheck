"use client";

import type { PDFDocumentProxy } from "pdfjs-dist";
import { useEffect, useRef, useState } from "react";

/** Draws one page to fill its container's width, sharp on high-density screens. */
export function PdfPage({
  pdf,
  page,
  label,
  onReady,
}: {
  pdf: PDFDocumentProxy;
  page: number;
  label: string;
  onReady: (ratio: number) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ratio, setRatio] = useState("210 / 297");

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let cancel: (() => void) | undefined;
    let isCurrent = true;

    async function draw(target: HTMLCanvasElement) {
      const proxy = await pdf.getPage(page);
      if (!isCurrent) return;
      const natural = proxy.getViewport({ scale: 1 });
      setRatio(`${natural.width} / ${natural.height}`);
      const density = Math.min(window.devicePixelRatio || 1, 2);
      const scale = (Math.max(target.clientWidth, 640) * density) / natural.width;
      const viewport = proxy.getViewport({ scale });
      target.width = Math.floor(viewport.width);
      target.height = Math.floor(viewport.height);
      const task = proxy.render({ canvas: target, viewport });
      cancel = () => task.cancel();
      await task.promise;
      if (isCurrent) onReady(natural.height / natural.width);
    }

    draw(element).catch((error: unknown) => {
      // Cancelling a render when the user moves on is expected.
      if (isCurrent) console.error("page_render_failed", error instanceof Error ? error.name : "");
    });
    return () => {
      isCurrent = false;
      cancel?.();
    };
  }, [pdf, page, onReady]);

  return (
    <canvas
      ref={canvas}
      role="img"
      aria-label={label}
      className="block w-full"
      style={{ aspectRatio: ratio }}
    />
  );
}
