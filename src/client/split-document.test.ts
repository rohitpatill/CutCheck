import { randomBytes } from "node:crypto";
import { crc32, deflateSync } from "node:zlib";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { splitDocument } from "./split-document";

async function pdf(pages: number): Promise<Blob> {
  const document = await PDFDocument.create();
  for (let page = 0; page < pages; page += 1) document.addPage().drawText(`Page ${page + 1}`);
  return new Blob([(await document.save()).slice().buffer]);
}
/** A picture of noise, which no format can make smaller: about 1.5 MB. */
function heavyPng(): Uint8Array {
  const side = 700;
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const sum = Buffer.alloc(4);
    sum.writeUInt32BE(crc32(body));
    return Buffer.concat([length, body, sum]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(side, 0);
  header.writeUInt32BE(side, 4);
  header.set([8, 2, 0, 0, 0], 8);
  const rows = Buffer.concat(
    Array.from({ length: side }, () => Buffer.concat([Buffer.from([0]), randomBytes(side * 3)])),
  );
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows, { level: 0 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const pagesOf = async (file: Blob) =>
  (await PDFDocument.load(await file.arrayBuffer())).getPageCount();

// Building and cutting real PDFs is slow when the whole suite runs at once.
const SLOW = 30_000;

describe("splitDocument", () => {
  it("sends a short PDF and a small picture as they are", async () => {
    const short = await pdf(20);
    expect(await splitDocument(short)).toEqual([{ file: short, offset: 0 }]);
    const picture = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])]);
    expect(await splitDocument(picture)).toEqual([{ file: picture, offset: 0 }]);
  });

  it("cuts a long PDF into parts of twenty pages that know where they start", async () => {
    const parts = await splitDocument(await pdf(45));
    expect(parts.map(({ offset }) => offset)).toEqual([0, 20, 40]);
    expect(await Promise.all(parts.map(({ file }) => pagesOf(file)))).toEqual([20, 20, 5]);
  });

  it(
    "cuts a heavy scan into parts that each fit one request",
    async () => {
      const scan = await PDFDocument.create();
      for (let page = 0; page < 3; page += 1) {
        const picture = await scan.embedPng(heavyPng());
        scan.addPage().drawImage(picture, { x: 0, y: 0, width: 500, height: 500 });
      }
      const parts = await splitDocument(new Blob([(await scan.save()).slice().buffer]));
      expect(parts.map(({ offset }) => offset)).toEqual([0, 2]);
      expect(Math.max(...parts.map(({ file }) => file.size))).toBeLessThan(4 * 1024 * 1024);
    },
    SLOW,
  );

  it("refuses a file with more pages than any policy has", async () => {
    await expect(splitDocument(await pdf(201))).rejects.toMatchObject({
      key: "error.file_too_large",
    });
  });
});
