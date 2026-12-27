import type { Anchor, ReadDocument } from "./claim";

/** Sarvam reads at most this many pages of wording in one job, so longer files go in parts. */
export const PART_PAGES = 20;

/** The policy schedule is looked for in the first pages only, to keep long policies affordable. */
export const SCHEDULE_PAGES = 20;

const shift = <T extends Anchor | null>(anchor: T, by: number): T =>
  anchor && { ...anchor, page: anchor.page + by };

/** Moves a part's page numbers to where its pages sit in the whole file. */
export function shiftPages(document: ReadDocument, by: number): ReadDocument {
  if (by === 0) return document;
  switch (document.kind) {
    case "letter": {
      const deductions = document.data.deductions.map((deduction) => ({
        ...deduction,
        anchor: shift(deduction.anchor, by),
      }));
      return { kind: "letter", data: { ...document.data, deductions } };
    }
    case "bill": {
      const lines = document.data.lines.map((line) => ({
        ...line,
        anchor: shift(line.anchor, by),
      }));
      return { kind: "bill", data: { ...document.data, lines } };
    }
    case "policy": {
      const passages = document.data.passages.map((passage) => ({
        ...passage,
        anchor: shift(passage.anchor, by),
      }));
      return { kind: "policy", data: { ...document.data, passages } };
    }
  }
}

/** For each field, the first part that states it. A total printed on the last page counts. */
function firstKnown<T extends object>(items: readonly T[]): T {
  const keys = Object.keys(items[0]!) as (keyof T)[];
  return Object.fromEntries(
    keys.map((key) => [key, items.find((item) => item[key] !== null)?.[key] ?? null]),
  ) as T;
}

/**
 * Puts a document that was read in parts back together, in page order. Rows
 * keep their order and get new ids, because each part numbered its own.
 */
export function joinParts(parts: readonly ReadDocument[]): ReadDocument {
  const [first] = parts;
  if (!first) throw new Error("A document has at least one part.");
  if (parts.length === 1) return first;

  switch (first.kind) {
    case "letter": {
      const letters = parts.flatMap((part) => (part.kind === "letter" ? [part.data] : []));
      const deductions = letters
        .flatMap((letter) => letter.deductions)
        .map((deduction, index) => ({ ...deduction, id: `deduction-${index + 1}` }));
      return { kind: "letter", data: { ...firstKnown(letters), deductions } };
    }
    case "bill": {
      const bills = parts.flatMap((part) => (part.kind === "bill" ? [part.data] : []));
      const lines = bills
        .flatMap((bill) => bill.lines)
        .map((line, index) => ({ ...line, id: `line-${index + 1}` }));
      return { kind: "bill", data: { ...firstKnown(bills), lines } };
    }
    case "policy": {
      const policies = parts.flatMap((part) => (part.kind === "policy" ? [part.data] : []));
      const passages = policies
        .flatMap((policy) => policy.passages)
        .map((passage, index) => ({ ...passage, id: `p${passage.anchor.page}-${index + 1}` }));
      return {
        kind: "policy",
        data: { schedule: firstKnown(policies.map((policy) => policy.schedule)), passages },
      };
    }
  }
}
