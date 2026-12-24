/** An error whose message is written for the user. */
export class ApiError extends Error {}

/** Calls our own API and turns every failure into an ApiError. */
export async function callApi<T>(path: string, init: RequestInit): Promise<T> {
  const response = await fetch(path, init).catch((error: unknown) => {
    if (init.signal?.aborted) throw error;
    throw new ApiError("You appear to be offline. Check your connection and try again.");
  });
  const body = (await response.json().catch(() => null)) as
    (T & { error?: { message: string } }) | null;
  if (!response.ok || body === null) {
    throw new ApiError(body?.error?.message ?? "Something went wrong. Try again.");
  }
  return body;
}
