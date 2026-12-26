import { expect, it } from "vitest";
import { identifyAudio } from "./listen";

const bytes = (...values: number[]) => new Uint8Array(values);

it.each([
  ["webm", bytes(0x1a, 0x45, 0xdf, 0xa3, 0)],
  ["ogg", bytes(0x4f, 0x67, 0x67, 0x53, 0)],
  ["m4a", bytes(0, 0, 0, 0x20, 0x66, 0x74, 0x79, 0x70)],
])("recognises a %s recording", (extension, start) => {
  expect(identifyAudio(start)?.extension).toBe(extension);
});

it("rejects anything else", () => {
  expect(identifyAudio(new TextEncoder().encode("%PDF-1.7"))).toBeNull();
  expect(identifyAudio(bytes())).toBeNull();
});
