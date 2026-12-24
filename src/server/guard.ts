import "server-only";
import { Problem } from "./problem";

/** Blocks other websites from spending our API credits through a visitor's browser. */
export function assertSameOrigin(request: Request): void {
  const site = request.headers.get("sec-fetch-site");
  if (site !== null && site !== "same-origin") {
    throw new Problem("forbidden", 403, "Requests from other sites are not allowed.");
  }
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin !== null && URL.parse(origin)?.host !== host) {
    throw new Problem("forbidden", 403, "Requests from other sites are not allowed.");
  }
}

interface Window {
  startedAt: number;
  count: number;
}

const windows = new Map<string, Window>();
const MAX_TRACKED_CLIENTS = 5_000;

/**
 * Fixed-window limit per client address, held in memory. Each server instance
 * counts separately, so this slows abuse down rather than enforcing a quota.
 */
export function assertWithinRate(
  request: Request,
  bucket: string,
  limit: number,
  windowSeconds: number,
  now = Date.now(),
): void {
  const client = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const key = `${bucket}:${client}`;
  const window = windows.get(key);

  if (!window || now - window.startedAt >= windowSeconds * 1000) {
    if (windows.size >= MAX_TRACKED_CLIENTS) windows.clear();
    windows.set(key, { startedAt: now, count: 1 });
    return;
  }
  window.count += 1;
  if (window.count > limit) {
    const retryAfter = Math.ceil((window.startedAt + windowSeconds * 1000 - now) / 1000);
    throw new Problem(
      "rate_limited",
      429,
      "Too many requests. Wait a little and try again.",
      retryAfter,
    );
  }
}
