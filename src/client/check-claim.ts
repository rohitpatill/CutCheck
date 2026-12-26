import type { Claim } from "@/domain/claim";
import type { Finding } from "@/domain/verdict";
import { ApiError, requestApi } from "./api";

type Line = { findings: Finding[] } | { done: true; failed: number };

/** Splits a streamed body into the JSON object on each line. */
async function* readLines(body: ReadableStream<Uint8Array>): AsyncGenerator<Line> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let rest = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return;
    const lines = (rest + decoder.decode(value, { stream: true })).split("\n");
    rest = lines.pop() ?? "";
    for (const line of lines) if (line) yield JSON.parse(line) as Line;
  }
}

/**
 * Checks every deduction against the policy. Findings are passed on as they
 * arrive. Resolves with how many deductions could not be checked.
 */
export async function checkClaim(
  claim: Claim,
  { signal, onFindings }: { signal: AbortSignal; onFindings: (findings: Finding[]) => void },
): Promise<number> {
  const response = await requestApi("/api/verdicts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(claim),
    signal,
  });
  try {
    for await (const line of readLines(response.body!)) {
      if ("done" in line) return line.failed;
      onFindings(line.findings);
    }
  } catch (error) {
    if (signal.aborted) throw error;
  }
  // The stream ended before the server said it was done.
  throw new ApiError("error.offline");
}
