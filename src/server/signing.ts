import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "./env";

/** Each purpose has its own key, so a signature for one cannot be used for another. */
type Purpose = "job-token" | "answer";

function digest(purpose: Purpose, body: string): Buffer {
  // The signing key is derived, so rotating the API key also expires every signature.
  const key = createHmac("sha256", env().SARVAM_API_KEY).update(`cutcheck/${purpose}/v1`).digest();
  return createHmac("sha256", key).update(body).digest();
}

/** Marks text as ours before the browser holds it. */
export function sign(purpose: Purpose, body: string): string {
  return digest(purpose, body).toString("base64url");
}

export function isSigned(purpose: Purpose, body: string, signature: string): boolean {
  const expected = digest(purpose, body);
  const actual = Buffer.from(signature, "base64url");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
