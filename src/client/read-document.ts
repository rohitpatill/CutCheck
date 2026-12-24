import type { DocumentKind, ReadDocument, ReadStatus } from "@/domain/claim";

const POLL_INTERVAL_MS = 2_000;
const GIVE_UP_AFTER_MS = 3 * 60 * 1000;

/** An error whose message is written for the user. */
export class ReadError extends Error {}

async function request<T>(init: RequestInit): Promise<T> {
  const response = await fetch("/api/documents", init).catch((error: unknown) => {
    if (init.signal?.aborted) throw error;
    throw new ReadError("You appear to be offline. Check your connection and try again.");
  });
  const body = (await response.json().catch(() => null)) as
    (T & { error?: { message: string } }) | null;
  if (!response.ok || body === null) {
    throw new ReadError(body?.error?.message ?? "Something went wrong. Try again.");
  }
  return body;
}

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
  const { token } = await request<{ token: string }>({ method: "POST", body: form, signal });
  onUploaded();

  const startedAt = Date.now();
  while (Date.now() - startedAt < GIVE_UP_AFTER_MS) {
    await wait(POLL_INTERVAL_MS, signal);
    const status = await request<ReadStatus>({
      headers: { Authorization: `Bearer ${token}` },
      signal,
    });
    if (status.status === "done") return status.document;
  }
  throw new ReadError("Reading is taking too long. Try again, or use a smaller file.");
}
