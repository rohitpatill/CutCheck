import { describe, expect, it } from "vitest";
import { fromRupees } from "@/domain/money";
import { rowAnchor } from "./annotations";
import { toLetter, toPassages, toSchedule } from "./map";
import { identify } from "./upload";

const cell = (bbox: number[] | null, region: number[], page = 1) => ({
  confidence: 0.9,
  sources: [{ page_num: page, region_norm: region, ...(bbox && { bbox_norm: bbox }) }],
});

describe("rowAnchor", () => {
  it("joins the cells of a row on a text PDF", () => {
    const annotation = {
      description: cell([0.1, 0.2, 0.4, 0.21], [0.09, 0.19, 0.41, 0.22]),
      amount: cell([0.8, 0.2, 0.9, 0.21], [0.79, 0.19, 0.91, 0.22]),
    };
    expect(rowAnchor("bill", annotation, ["description", "amount"])).toEqual({
      document: "bill",
      page: 1,
      box: [0.1, 0.2, 0.9, 0.21],
      precision: "exact",
    });
  });

  it("widens to the table on a scan without taking the table's height", () => {
    const table = [0.05, 0.1, 0.95, 0.9];
    const annotation = {
      description: cell([0.2, 0.3, 0.5, 0.32], table),
      amount: cell(null, table),
    };
    expect(rowAnchor("bill", annotation, ["description", "amount"])?.box).toEqual([
      0.05, 0.3, 0.95, 0.32,
    ]);
  });

  it("marks the table as an area when a scan gives no row position", () => {
    const annotation = { amount: cell(null, [0.05, 0.1, 0.95, 0.9], 2) };
    expect(rowAnchor("bill", annotation, ["amount"])).toEqual({
      document: "bill",
      page: 2,
      box: [0.05, 0.1, 0.95, 0.9],
      precision: "area",
    });
  });

  it("gives no anchor when there is no position at all", () => {
    expect(rowAnchor("bill", undefined, ["amount"])).toBeNull();
    expect(rowAnchor("bill", { amount: { confidence: 0 } }, ["amount"])).toBeNull();
  });
});

describe("toLetter", () => {
  it("treats blanks and dashes as missing, not as reasons", () => {
    const letter = toLetter(
      {
        claimed_amount: "3,15,350",
        letter_date: "08/12/2026",
        deductions: [
          { description: "Non-medical  items", amount: 9850, reason: "—", cited_clause: "N/A" },
          { description: "Unreadable", amount: null },
        ],
      },
      {},
    );
    expect(letter.claimed).toBe(fromRupees(315350));
    expect(letter.letterDate).toBeNull();
    expect(letter.paid).toBeNull();
    expect(letter.deductions).toHaveLength(1);
    expect(letter.deductions[0]).toMatchObject({
      description: "Non-medical items",
      reason: null,
      citedClause: null,
    });
  });
});

describe("toSchedule", () => {
  it("works out a room limit given as a share of the sum insured", () => {
    const schedule = toSchedule({ sum_insured: 500_000, room_rent_limit_percent: 1 });
    expect(schedule.roomRentLimitPerDay).toBe(fromRupees(5000));
    expect(toSchedule({ sum_insured: 500_000 }).roomRentLimitPerDay).toBeNull();
  });
});

describe("toPassages", () => {
  it("keeps reading order and drops blocks without a position", () => {
    const box = [0.1, 0.1, 0.9, 0.2];
    const blocks = [
      { text: "second", reading_order: 2, bbox_norm: box },
      { text: "first", reading_order: 1, bbox_norm: box },
      { text: "nowhere", reading_order: 3 },
    ];
    const passages = toPassages({ documents: [{ pages: [{ page_num: 3, blocks }] }] });
    expect(passages.map((passage) => passage.text)).toEqual(["first", "second"]);
    expect(passages[0]?.anchor.page).toBe(3);
  });
});

describe("identify", () => {
  it("goes by content, not by name", () => {
    expect(identify(new TextEncoder().encode("%PDF-1.7"))?.contentType).toBe("application/pdf");
    expect(identify(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))?.extension).toBe("jpg");
    expect(identify(new TextEncoder().encode("<html>"))).toBeNull();
    expect(identify(new Uint8Array())).toBeNull();
  });
});
