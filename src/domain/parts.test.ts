import { describe, expect, it } from "vitest";
import type { Anchor, HospitalBill, Policy, ReadDocument } from "./claim";
import type { Paise } from "./money";
import { joinParts, shiftPages } from "./parts";

const at = (page: number): Anchor => ({
  document: "bill",
  page,
  box: [0, 0, 1, 1],
  precision: "exact",
});
const line = (id: string, page: number) => ({
  id,
  section: null,
  description: id,
  quantity: null,
  rate: null,
  amount: 100 as Paise,
  anchor: at(page),
});
const bill = (data: Partial<HospitalBill>): ReadDocument => ({
  kind: "bill",
  data: {
    hospital: null,
    billNumber: null,
    patient: null,
    admissionDate: null,
    dischargeDate: null,
    total: null,
    lines: [],
    ...data,
  },
});

describe("shiftPages", () => {
  it("moves a part's rows to their pages in the whole file", () => {
    const shifted = shiftPages(bill({ lines: [line("line-1", 2)] }), 20);
    expect(shifted.kind === "bill" && shifted.data.lines[0]?.anchor?.page).toBe(22);
  });
});

describe("joinParts", () => {
  it("returns a single part as it is", () => {
    const only = bill({ hospital: "Nirmala" });
    expect(joinParts([only])).toBe(only);
  });

  it("keeps the rows in order, renumbers them and takes each field from the first part that has it", () => {
    const joined = joinParts([
      bill({ hospital: "Nirmala", lines: [line("line-1", 1), line("line-2", 1)] }),
      bill({ total: 300 as Paise, lines: [line("line-1", 21)] }),
    ]);
    expect(joined.kind === "bill" && joined.data).toMatchObject({
      hospital: "Nirmala",
      total: 300,
      lines: [{ id: "line-1" }, { id: "line-2" }, { id: "line-3", anchor: { page: 21 } }],
    });
  });

  it("gives every passage of a long policy its own id", () => {
    const passage = (page: number) => ({
      id: "p1-1",
      text: "text",
      anchor: { ...at(page), document: "policy" as const },
    });
    const empty = {
      insurer: null,
      product: null,
      policyNumber: null,
      sumInsured: null,
      roomRentLimitPerDay: null,
      copayPercent: null,
      copayCondition: null,
      firstInceptionDate: null,
    };
    const part = (data: Policy): ReadDocument => ({ kind: "policy", data });
    const joined = joinParts([
      part({ schedule: { ...empty, copayPercent: 10 }, passages: [passage(1), passage(1)] }),
      part({ schedule: empty, passages: [passage(21)] }),
    ]);
    if (joined.kind !== "policy") throw new Error("not a policy");
    expect(joined.data.schedule.copayPercent).toBe(10);
    expect(joined.data.passages.map(({ id }) => id)).toEqual(["p1-1", "p1-2", "p21-3"]);
  });
});
