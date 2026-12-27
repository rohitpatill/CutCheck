import { PART_PAGES } from "@/domain/parts";
import { ApiError } from "./api";

/** Our server takes requests of up to 4 MB, so each part stays under that. */
const MAX_PART_BYTES = 3.8 * 1024 * 1024;
/** More than a policy with all its annexures. A longer file is the wrong file. */
const MAX_PAGES = 200;
const LONGEST_SIDE = 2400;

export interface Part {
  file: Blob;
  /** How many pages of the whole file come before this part. */
  offset: number;
}

const tooLarge = () => new ApiError("error.file_too_large");

async function isPdf(file: Blob): Promise<boolean> {
  return (await file.slice(0, 5).text()) === "%PDF-";
}

/** Phone photos are often over the limit. The text stays readable at this size. */
async function shrinkImage(file: Blob): Promise<Blob> {
  const image = await createImageBitmap(file).catch(() => {
    throw tooLarge();
  });
  let scale = Math.min(1, LONGEST_SIDE / Math.max(image.width, image.height));
  for (let attempt = 0; attempt < 4; attempt += 1, scale *= 0.75) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
    const smaller = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.85),
    );
    if (smaller && smaller.size <= MAX_PART_BYTES) return smaller;
  }
  throw tooLarge();
}

/**
 * Cuts a long or heavy PDF into parts that fit one request and one reading
 * job each, and makes a heavy photo smaller. A file that already fits goes as
 * it is, so most uploads never load the PDF library.
 */
export async function splitDocument(file: Blob): Promise<Part[]> {
  const whole = [{ file, offset: 0 }];
  if (!(await isPdf(file))) {
    return file.size <= MAX_PART_BYTES ? whole : [{ file: await shrinkImage(file), offset: 0 }];
  }

  const { PDFDocument } = await import("pdf-lib");
  const source = await PDFDocument.load(await file.arrayBuffer(), {
    ignoreEncryption: true,
    updateMetadata: false,
  }).catch(() => null);
  // A file the library cannot open or copy from goes whole, and the reader decides.
  if (!source || source.isEncrypted) {
    if (file.size > MAX_PART_BYTES) throw tooLarge();
    return whole;
  }

  const total = source.getPageCount();
  if (total > MAX_PAGES) throw tooLarge();
  if (total <= PART_PAGES && file.size <= MAX_PART_BYTES) return whole;

  const parts: Part[] = [];
  for (let offset = 0; offset < total;) {
    // A scan can be heavy, so a part is halved until it fits.
    for (let count = Math.min(PART_PAGES, total - offset); ; count = Math.ceil(count / 2)) {
      const part = await PDFDocument.create();
      const indices = Array.from({ length: count }, (_, index) => offset + index);
      for (const page of await part.copyPages(source, indices)) part.addPage(page);
      const bytes = await part.save();
      if (bytes.byteLength <= MAX_PART_BYTES) {
        parts.push({ file: new Blob([bytes.slice().buffer], { type: "application/pdf" }), offset });
        offset += count;
        break;
      }
      if (count === 1) throw tooLarge();
    }
  }
  return parts;
}
