import "server-only";
import { z } from "zod";
import { DOCUMENT_KINDS } from "@/domain/claim";
import { Problem } from "./problem";
import { isSigned, sign } from "./signing";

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

/**
 * The server keeps no record of uploads. The browser holds this signed token
 * instead, which stops anyone reading results by guessing job ids.
 */
export function issueJobToken(job: JobReference, now = Date.now()): string {
  const payload = { ...job, expiresAt: Math.floor(now / 1000) + LIFETIME_SECONDS };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign("job-token", body)}`;
}

export function readJobToken(token: string, now = Date.now()): JobReference {
  const invalid = () =>
    new Problem("not_found", 404, "This upload has expired. Add the file again.");

  const [body, signature, ...rest] = token.split(".");
  if (!body || !signature || rest.length) throw invalid();
  if (!isSigned("job-token", body, signature)) throw invalid();

  const payload = payloadSchema.parse(JSON.parse(Buffer.from(body, "base64url").toString()));
  if (payload.expiresAt * 1000 <= now) throw invalid();
  const { kind, extractJob, parseJob } = payload;
  return { kind, extractJob, parseJob };
}
