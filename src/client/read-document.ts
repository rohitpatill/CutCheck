import type { DocumentKind, ReadDocument, ReadStatus } from "@/domain/claim";
import { joinParts } from "@/domain/parts";
import { ApiError, callApi } from "./api";
import { type Part, splitDocument } from "./split-document";

const POLL_INTERVAL_MS = 2_000;
const GIVE_UP_AFTER_MS = 3 * 60 * 1000;

/** Mobile connections drop for a moment. The reading goes on without them. */
const MAX_MISSED_POLLS = 5;
const PASSING_ERRORS: readonly string[] = [
  "error.offline",
  "error.internal",
  "error.rate_limited",
  "error.reader_unavailable",
];
const isPassing = (error: unknown) =>
  error instanceof ApiError && PASSING_ERRORS.includes(error.key);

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

/** Sends one part and returns the token that its reading is asked for with. */
async function upload(kind: DocumentKind, { file, offset }: Part, signal: AbortSignal) {
  const form = new FormData();
  form.set("kind", kind);
  form.set("offset", String(offset));
  form.set("file", file);
  const { token } = await callApi<{ token: string }>("/api/documents", {
    method: "POST",
    body: form,
    signal,
  });
  return token;
}

/** Asks until a part has been read. */
async function untilRead(token: string, signal: AbortSignal): Promise<ReadDocument> {
  let missed = 0;
  const startedAt = Date.now();
  while (Date.now() - startedAt < GIVE_UP_AFTER_MS) {
    await wait(POLL_INTERVAL_MS, signal);
    try {
      const status = await callApi<ReadStatus>("/api/documents", {
        headers: { Authorization: `Bearer ${token}` },
        signal,
      });
      if (status.status === "done") return status.document;
      missed = 0;
    } catch (error) {
      missed += 1;
      if (!isPassing(error) || missed > MAX_MISSED_POLLS) throw error;
    }
  }
  throw new ApiError("error.timeout");
}

/**
 * Uploads a document and resolves with its contents once it has been read. A
 * long or heavy file goes up in parts, which are read side by side and joined.
 */
export async function readDocument(
  kind: DocumentKind,
  file: File,
  {
    signal,
    onUploaded,
  }: {
    signal: AbortSignal;
    /** Called once all parts are up, and again as each part has been read. */
    onUploaded: (progress: { read: number; parts: number }) => void;
  },
): Promise<ReadDocument> {
  const parts = await splitDocument(file);
  const tokens: string[] = [];
  // One after the other: together they would be several heavy requests at once.
  for (const part of parts) tokens.push(await upload(kind, part, signal));
  let read = 0;
  onUploaded({ read, parts: parts.length });
  return joinParts(
    await Promise.all(
      tokens.map(async (token) => {
        const part = await untilRead(token, signal);
        read += 1;
        onUploaded({ read, parts: parts.length });
        return part;
      }),
    ),
  );
}
