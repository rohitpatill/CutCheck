import { describe, expect, it } from "vitest";
import type { Claim } from "./claim";
import { datedFacts, fullMonths, fullYears } from "./dates";

describe("fullMonths and fullYears", () => {
  it("counts a month only once its day is reached", () => {
    expect(fullMonths("2022-03-14", "2026-10-14")).toBe(55);
    expect(fullMonths("2022-03-14", "2026-10-13")).toBe(54);
  });

  it("counts a birthday only once it has come", () => {
    expect(fullYears("1958-02-04", "2015-04-01")).toBe(57);
    expect(fullYears("1958-04-02", "2015-04-01")).toBe(56);
  });

  it("gives nothing for dates the wrong way round", () => {
    expect(fullMonths("2026-01-01", "2025-01-01")).toBeNull();
  });
});

describe("datedFacts", () => {
  const claim = (dateOfBirth: string | null, first: string | null, admitted: string | null) =>
    ({
      bill: { admissionDate: admitted },
      policy: { schedule: { dateOfBirth, firstInceptionDate: first } },
    }) as Claim;

  it("states the ages and the length of cover", () => {
    expect(datedFacts(claim("1958-02-04", "2015-04-01", "2026-10-12"))).toEqual([
      "The insured person was 57 years old on 2015-04-01, the date first insured.",
      "The insured person was 68 years old on 2026-10-12, the date of admission.",
      "On 2026-10-12, the date of admission, the insured person had been covered for 138 full months, since 2015-04-01.",
    ]);
  });

  it("says nothing about a date that is not printed", () => {
    expect(datedFacts(claim(null, "2022-03-14", null))).toEqual([]);
  });
});
