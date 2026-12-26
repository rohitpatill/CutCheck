import { describe, expect, it } from "vitest";
import { strayNumbers } from "./numbers";

describe("strayNumbers", () => {
  const facts = "Implants ₹34,500 at 37.5% under clause 3.2, 14 days";

  it("accepts numbers however they are grouped", () => {
    expect(strayNumbers("₹34500 was cut at 37.5% (clause 3.2).", facts)).toEqual([]);
  });

  it("finds a number that was made up or added together", () => {
    expect(strayNumbers("You can ask for ₹45,150 within 15 days.", facts)).toEqual(["45150", "15"]);
  });
});
