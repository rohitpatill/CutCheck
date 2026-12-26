import { en, type MessageKey } from "@/i18n/messages/en";

type ErrorKey = Extract<MessageKey, `error.${string}` | "speech.failed">;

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

/** Calls our own API. Resolves only with a successful response. */
export async function requestApi(path: string, init: RequestInit): Promise<Response> {
  const response = await fetch(path, init).catch((error: unknown) => {
    if (init.signal?.aborted) throw error;
    throw new ApiError("error.offline");
  });
  if (response.ok) return response;
  const body = (await response.json().catch(() => null)) as { error?: { code: string } } | null;
  const key = `error.${body?.error?.code}`;
  throw new ApiError(key in en ? (key as ErrorKey) : "error.internal");
}

/** Calls our own API and reads the JSON it returns. */
export async function callApi<T>(path: string, init: RequestInit): Promise<T> {
  const response = await requestApi(path, init);
  try {
    return (await response.json()) as T;
  } catch {
    throw new ApiError("error.internal");
  }
}
