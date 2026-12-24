import { describe, expect, it } from "vitest";
import type { Anchor } from "./claim";
import { toBands } from "./crop";

const at = (page: number, top: number, bottom: number): Anchor => ({
  document: "bill",
  page,
  box: [0.1, top, 0.9, bottom],
  precision: "exact",
});

describe("toBands", () => {
  it("joins neighbouring rows and keeps distant ones and other pages apart", () => {
    const bands = toBands([
      at(2, 0.1, 0.12),
      at(1, 0.8, 0.82),
      at(1, 0.2, 0.22),
      at(1, 0.23, 0.25),
    ]);
    expect(bands.map(({ page, anchors }) => [page, anchors.length])).toEqual([
      [1, 2],
      [1, 1],
      [2, 1],
    ]);
  });

  it("stays on the page", () => {
    const [band] = toBands([at(1, 0, 1)]);
    expect(band).toMatchObject({ top: 0, bottom: 1 });
  });
});
