import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { DOCUMENT_KINDS } from "@/domain/claim";
import { env } from "./env";
import { Problem } from "./problem";

const LIFETIME_SECONDS = 60 * 60;

// Sarvam ids are UUIDs, sometimes with a date prefix.
const jobId = z.string().regex(/^[\w-]{8,80}$/);

const payloadSchema = z.object({
  kind: z.enum(DOCUMENT_KINDS),
  extractJob: jobId,
  parseJob: jobId.nullable(),
  expiresAt: z.number().int(),
});

export type JobReference = Omit<z.infer<typeof payloadSchema>, "expiresAt">;

function sign(body: string): Buffer {
  // The signing key is derived, so rotating the API key also expires every token.
  const key = createHmac("sha256", env().SARVAM_API_KEY).update("cutcheck/job-token/v1").digest();
  return createHmac("sha256", key).update(body).digest();
}

/**
 * The server keeps no record of uploads. The browser holds this signed token
 * instead, which stops anyone reading results by guessing job ids.
 */
export function issueJobToken(job: JobReference, now = Date.now()): string {
  const payload = { ...job, expiresAt: Math.floor(now / 1000) + LIFETIME_SECONDS };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body).toString("base64url")}`;
}

export function readJobToken(token: string, now = Date.now()): JobReference {
  const invalid = () =>
    new Problem("not_found", 404, "This upload has expired. Add the file again.");

  const [body, signature, ...rest] = token.split(".");
  if (!body || !signature || rest.length) throw invalid();
  const expected = sign(body);
  const actual = Buffer.from(signature, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) throw invalid();

  const payload = payloadSchema.parse(JSON.parse(Buffer.from(body, "base64url").toString()));
  if (payload.expiresAt * 1000 <= now) throw invalid();
  const { kind, extractJob, parseJob } = payload;
  return { kind, extractJob, parseJob };
}
