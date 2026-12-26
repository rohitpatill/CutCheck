import { en, type MessageKey } from "@/i18n/messages/en";

/** Carries the key of a message, so that it can be shown in any language. */
export class ApiError extends Error {
  constructor(readonly key: MessageKey) {
    super(en[key]);
    this.name = "ApiError";
  }
}

export function errorKey(error: unknown): MessageKey {
  return error instanceof ApiError ? error.key : "error.internal";
}

const SHOWN_AS_IS: readonly MessageKey[] = [
  "error.daily_limit",
  "error.rate_limited",
  "error.offline",
];

/** Keeps the errors a user can act on, and says the rest in words that fit the feature. */
export function errorKeyOr(error: unknown, fallback: MessageKey): MessageKey {
  return error instanceof ApiError && SHOWN_AS_IS.includes(error.key) ? error.key : fallback;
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
  throw new ApiError(key in en ? (key as MessageKey) : "error.internal");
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
