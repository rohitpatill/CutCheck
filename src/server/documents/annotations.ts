import "server-only";
import { z } from "zod";
import type { Anchor, Box, DocumentKind } from "@/domain/claim";

const box = z.tuple([z.number(), z.number(), z.number(), z.number()]);

const leafSchema = z.object({
  sources: z
    .array(
      z.object({
        page_num: z.number().int().positive(),
        bbox_norm: box.nullish(),
        region_norm: box.nullish(),
      }),
    )
    .nullish(),
});

const clamp = (value: number) => Math.min(1, Math.max(0, value));

function union(boxes: readonly Box[]): Box {
  return [
    clamp(Math.min(...boxes.map((b) => b[0]))),
    clamp(Math.min(...boxes.map((b) => b[1]))),
    clamp(Math.max(...boxes.map((b) => b[2]))),
    clamp(Math.max(...boxes.map((b) => b[3]))),
  ];
}

/**
 * Works out where a table row sits from the annotations of its cells.
 *
 * Text PDFs give every cell a tight box. Scans give amounts only the box of the
 * whole table, so the row is taken from the cells that do have a tight box and
 * widened to the table's edges. When no cell has one, the table itself is marked.
 */
export function rowAnchor(
  document: DocumentKind,
  annotation: unknown,
  fields: readonly string[],
): Anchor | null {
  if (typeof annotation !== "object" || annotation === null) return null;
  const cells = annotation as Record<string, unknown>;

  const sources = fields.flatMap((field) => {
    const leaf = leafSchema.safeParse(cells[field]);
    return leaf.success ? (leaf.data.sources ?? []).slice(0, 1) : [];
  });
  const lead = sources.find((source) => source.bbox_norm);
  if (!lead) {
    const area = sources.find((source) => source.region_norm);
    return area?.region_norm
      ? { document, page: area.page_num, box: union([area.region_norm]), precision: "area" }
      : null;
  }

  const onPage = sources.filter((source) => source.page_num === lead.page_num);
  const tight = onPage.flatMap((source) => (source.bbox_norm ? [source.bbox_norm] : []));
  const row = union(tight);
  const table = onPage.find((source) => !source.bbox_norm && source.region_norm)?.region_norm;

  return {
    document,
    page: lead.page_num,
    precision: "exact",
    box: table
      ? [clamp(Math.min(row[0], table[0])), row[1], clamp(Math.max(row[2], table[2])), row[3]]
      : row,
  };
}
