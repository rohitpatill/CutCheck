import "server-only";
import type { z } from "zod";
import { Problem } from "./problem";

/** Reads a JSON body from the browser. Its size and shape are never trusted. */
export async function readJsonBody<T>(
  request: Request,
  schema: z.ZodType<T>,
  maxBytes: number,
): Promise<T> {
  const body = await request.text();
  if (body.length > maxBytes) {
    throw new Problem("file_too_large", 413, "This claim is too large to check.");
  }
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    throw new Problem("bad_request", 400, "The claim could not be read. Try again.");
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    throw new Problem("bad_request", 400, "The claim could not be read. Try again.");
  }
  return parsed.data;
}
