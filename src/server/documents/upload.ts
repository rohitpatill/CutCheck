import "server-only";
import { DOCUMENT_KINDS, type DocumentKind } from "@/domain/claim";
import { Problem } from "../problem";

/** Serverless hosts cap request bodies at about 4.5 MB, so stay under that. */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

export interface Upload {
  kind: DocumentKind;
  bytes: Uint8Array;
  contentType: string;
  extension: string;
}

const SIGNATURES = [
  { contentType: "application/pdf", extension: "pdf", magic: [0x25, 0x50, 0x44, 0x46, 0x2d] },
  { contentType: "image/png", extension: "png", magic: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a] },
  { contentType: "image/jpeg", extension: "jpg", magic: [0xff, 0xd8, 0xff] },
] as const;

/** Trusts the file's leading bytes, not the name or type the browser claims. */
export function identify(bytes: Uint8Array) {
  return (
    SIGNATURES.find(({ magic }) => magic.every((byte, index) => bytes[index] === byte)) ?? null
  );
}

function tooLarge(): Problem {
  return new Problem("file_too_large", 413, "This file is over 4 MB. Try a smaller scan.");
}

export async function readUpload(request: Request): Promise<Upload> {
  const declared = Number(request.headers.get("content-length"));
  if (declared > MAX_UPLOAD_BYTES + 10_000) throw tooLarge();

  const form = await request.formData().catch(() => {
    throw new Problem("bad_request", 400, "The upload was incomplete. Try again.");
  });

  const kind = DOCUMENT_KINDS.find((candidate) => candidate === form.get("kind"));
  const file = form.get("file");
  if (!kind || !(file instanceof File) || file.size === 0) {
    throw new Problem("bad_request", 400, "Choose a file to upload.");
  }
  if (file.size > MAX_UPLOAD_BYTES) throw tooLarge();

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = identify(bytes);
  if (!type) {
    throw new Problem("unsupported_file", 415, "Use a PDF, JPG or PNG file.");
  }
  return { kind, bytes, contentType: type.contentType, extension: type.extension };
}
