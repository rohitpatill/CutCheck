import "server-only";
import { SarvamAIError } from "sarvamai";

export type ProblemCode =
  | "bad_request"
  | "forbidden"
  | "not_found"
  | "file_too_large"
  | "unsupported_file"
  | "unreadable_document"
  | "rate_limited"
  | "daily_limit"
  | "reader_unavailable"
  | "internal";

/** An error that is safe to show to the user. Anything else is reported as "internal". */
export class Problem extends Error {
  constructor(
    readonly code: ProblemCode,
    readonly status: number,
    message: string,
    readonly retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = "Problem";
  }
}

function fromSarvam(error: SarvamAIError): Problem {
  if (error.statusCode === 429) {
    return new Problem("rate_limited", 429, "The reader is busy. Try again in a minute.", 60);
  }
  if (error.statusCode === 413) {
    return new Problem("file_too_large", 413, "This file is too large to read.");
  }
  if (error.statusCode === 400 || error.statusCode === 422) {
    return new Problem(
      "unreadable_document",
      422,
      "This file could not be read. Try a clearer copy.",
    );
  }
  return new Problem(
    "reader_unavailable",
    502,
    "The document reader is not responding. Try again.",
  );
}

/**
 * Turns any thrown value into a JSON response. Logs carry the route, status and
 * Sarvam request id only, never file names or document contents.
 */
export function toErrorResponse(error: unknown, route: string): Response {
  let problem: Problem;
  if (error instanceof Problem) {
    problem = error;
  } else if (error instanceof SarvamAIError) {
    problem = fromSarvam(error);
    console.error("sarvam_error", { route, status: error.statusCode, requestId: error.requestId });
  } else {
    problem = new Problem("internal", 500, "Something went wrong on our side. Try again.");
    console.error("unexpected_error", { route, name: error instanceof Error ? error.name : "?" });
  }

  const headers = new Headers({ "Cache-Control": "no-store" });
  if (problem.retryAfterSeconds) headers.set("Retry-After", String(problem.retryAfterSeconds));
  return Response.json(
    { error: { code: problem.code, message: problem.message } },
    { status: problem.status, headers },
  );
}
