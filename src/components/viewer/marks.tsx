import type { Anchor } from "@/domain/claim";

const PADDING = 0.006;

/** Marker strokes over a page. The parent must be positioned and page-sized. */
export function Marks({ anchors }: { anchors: readonly Anchor[] }) {
  return anchors.map(({ box: [x1, y1, x2, y2], precision }) => (
    <div
      key={`${x1},${y1},${x2},${y2}`}
      data-mark
      className={`pointer-events-none absolute mix-blend-multiply ${
        precision === "exact" ? "bg-marker" : "border-4 border-marker"
      }`}
      style={{
        left: `${(x1 - PADDING) * 100}%`,
        top: `${(y1 - PADDING / 2) * 100}%`,
        width: `${(x2 - x1 + PADDING * 2) * 100}%`,
        height: `${(y2 - y1 + PADDING) * 100}%`,
      }}
    />
  ));
}
