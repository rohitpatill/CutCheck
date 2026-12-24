import type { DocumentKind, ReadDocument, ReadStatus } from "@/domain/claim";
import { ApiError, callApi } from "./api";

const POLL_INTERVAL_MS = 2_000;
const GIVE_UP_AFTER_MS = 3 * 60 * 1000;

function wait(milliseconds: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer);
      reject(signal.reason as Error);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", abort);
      resolve();
    }, milliseconds);
    signal.addEventListener("abort", abort, { once: true });
  });
}

/** Uploads a document and resolves with its contents once it has been read. */
export async function readDocument(
  kind: DocumentKind,
  file: File,
  { signal, onUploaded }: { signal: AbortSignal; onUploaded: () => void },
): Promise<ReadDocument> {
  const form = new FormData();
  form.set("kind", kind);
  form.set("file", file);
  const { token } = await callApi<{ token: string }>("/api/documents", {
    method: "POST",
    body: form,
    signal,
  });
  onUploaded();

  const startedAt = Date.now();
  while (Date.now() - startedAt < GIVE_UP_AFTER_MS) {
    await wait(POLL_INTERVAL_MS, signal);
    const status = await callApi<ReadStatus>("/api/documents", {
      headers: { Authorization: `Bearer ${token}` },
      signal,
    });
    if (status.status === "done") return status.document;
  }
  throw new ApiError("Reading is taking too long. Try again, or use a smaller file.");
}
