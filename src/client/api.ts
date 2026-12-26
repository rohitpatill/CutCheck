import { en, type MessageKey } from "@/i18n/messages/en";

type ErrorKey = Extract<MessageKey, `error.${string}`>;

/** Carries the key of a message, so that it can be shown in any language. */
export class ApiError extends Error {
  constructor(readonly key: ErrorKey) {
    super(en[key]);
    this.name = "ApiError";
  }
}

export function errorKey(error: unknown): ErrorKey {
  return error instanceof ApiError ? error.key : "error.internal";
}

/** Calls our own API and turns every failure into an ApiError. */
export async function callApi<T>(path: string, init: RequestInit): Promise<T> {
  const response = await fetch(path, init).catch((error: unknown) => {
    if (init.signal?.aborted) throw error;
    throw new ApiError("error.offline");
  });
  const body = (await response.json().catch(() => null)) as
    (T & { error?: { code: string } }) | null;
  if (!response.ok || body === null) {
    const key = `error.${body?.error?.code}`;
    throw new ApiError(key in en ? (key as ErrorKey) : "error.internal");
  }
  return body;
}
