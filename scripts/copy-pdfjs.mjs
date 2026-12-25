/**
 * Copies the decoders and fonts pdf.js loads on demand to public/pdfjs.
 *
 * Scanned PDFs often use JPEG 2000 or JBIG2 images, and older ones leave out
 * their fonts. Serving these files ourselves keeps the page free of other
 * origins. Runs before dev and build, so the copies always match the package.
 */
import { cp, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";

const source = path.dirname(createRequire(import.meta.url).resolve("pdfjs-dist/package.json"));
const target = path.resolve(import.meta.dirname, "../public/pdfjs");

await rm(target, { recursive: true, force: true });
await Promise.all(
  ["wasm", "standard_fonts", "cmaps", "iccs"].map((folder) =>
    cp(path.join(source, folder), path.join(target, folder), { recursive: true }),
  ),
);
