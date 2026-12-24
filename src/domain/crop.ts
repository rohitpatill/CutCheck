import type { Anchor } from "./claim";

/** A full-width band of one page, with the marks that fall inside it. */
export interface Band {
  page: number;
  top: number;
  bottom: number;
  anchors: Anchor[];
}

const MARGIN = 0.018;
/** Marks closer than this share one band, so table rows read as a table. */
const JOIN_WITHIN = 0.05;

export function toBands(anchors: readonly Anchor[]): Band[] {
  const sorted = [...anchors].sort((a, b) => a.page - b.page || a.box[1] - b.box[1]);
  const bands: Band[] = [];
  for (const anchor of sorted) {
    const top = Math.max(0, anchor.box[1] - MARGIN);
    const bottom = Math.min(1, anchor.box[3] + MARGIN);
    const last = bands.at(-1);
    if (last && last.page === anchor.page && top - last.bottom <= JOIN_WITHIN) {
      last.bottom = Math.max(last.bottom, bottom);
      last.anchors.push(anchor);
    } else {
      bands.push({ page: anchor.page, top, bottom, anchors: [anchor] });
    }
  }
  return bands;
}
