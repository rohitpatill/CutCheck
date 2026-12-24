import { describe, expect, it } from "vitest";
import { formatRupees, fromRupees, subtract, sum } from "./money";

describe("money", () => {
  it("adds amounts exactly where floating point rupees would not", () => {
    expect(0.1 + 0.2).not.toBe(0.3);
    expect(sum([fromRupees(0.1), fromRupees(0.2)])).toBe(fromRupees(0.3));
  });

  it.each([
    [0, "₹0"],
    [999, "₹999"],
    [157850, "₹1,57,850"],
    [10000000, "₹1,00,00,000"],
    [1234.5, "₹1,234.50"],
  ])("formats %d in Indian grouping", (rupees, expected) => {
    expect(formatRupees(fromRupees(rupees))).toBe(expected);
  });

  it("shows a minus sign for negative differences", () => {
    expect(formatRupees(subtract(fromRupees(100), fromRupees(250)))).toBe("−₹150");
  });

  it("rejects values that are not numbers", () => {
    expect(() => fromRupees(Number.NaN)).toThrow(RangeError);
  });
});
