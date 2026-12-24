import { describe, expect, it } from "vitest";
import type { HospitalBill, SettlementLetter } from "./claim";
import { fromRupees } from "./money";
import { type CheckId, reconcile } from "./reconcile";

function letter(overrides: Partial<SettlementLetter> = {}): SettlementLetter {
  return {
    insurer: null,
    claimNumber: null,
    policyNumber: null,
    patient: null,
    letterDate: null,
    documentsReceivedDate: null,
    claimed: fromRupees(1000),
    totalDeducted: fromRupees(300),
    paid: fromRupees(700),
    deductions: [100, 200].map((amount, index) => ({
      id: `d${index}`,
      description: "Deduction",
      amount: fromRupees(amount),
      reason: null,
      citedClause: null,
      anchor: null,
    })),
    ...overrides,
  };
}

function bill(overrides: Partial<HospitalBill> = {}): HospitalBill {
  return {
    hospital: null,
    billNumber: null,
    patient: null,
    admissionDate: null,
    dischargeDate: null,
    total: fromRupees(1000),
    lines: [600, 400].map((amount, index) => ({
      id: `b${index}`,
      section: null,
      description: "Charge",
      quantity: null,
      rate: null,
      amount: fromRupees(amount),
      anchor: null,
    })),
    ...overrides,
  };
}

const find = (id: CheckId, checks: ReturnType<typeof reconcile>) =>
  checks.find((check) => check.id === id)!;

describe("reconcile", () => {
  it("passes every check when the documents agree", () => {
    expect(reconcile(letter(), bill()).map((check) => check.status)).toEqual([
      "match",
      "match",
      "match",
      "match",
    ]);
  });

  it("reports the exact difference when a deduction was misread", () => {
    const checks = reconcile(letter({ totalDeducted: fromRupees(300.5) }), bill());
    const check = find("deductions-add-up", checks);
    expect(check.status).toBe("mismatch");
    expect(check.difference).toBe(fromRupees(-0.5));
  });

  it("computes the paid amount from the deduction rows, not the printed total", () => {
    const checks = reconcile(
      letter({ totalDeducted: fromRupees(250), paid: fromRupees(750) }),
      bill(),
    );
    expect(find("paid-amount-follows", checks).computed).toBe(fromRupees(700));
    expect(find("paid-amount-follows", checks).status).toBe("mismatch");
  });

  it("says a figure is missing instead of treating it as zero", () => {
    const checks = reconcile(letter({ deductions: [], paid: null }), bill({ lines: [] }));
    expect(find("deductions-add-up", checks).status).toBe("missing");
    expect(find("paid-amount-follows", checks).status).toBe("missing");
    expect(find("bill-lines-add-up", checks).status).toBe("missing");
  });

  it("flags a claim that differs from the bill", () => {
    const checks = reconcile(letter(), bill({ total: fromRupees(1200) }));
    expect(find("bill-matches-claim", checks).difference).toBe(fromRupees(200));
  });
});
