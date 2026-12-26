import { spendBudget } from "@/server/budget";
import { assertSameOrigin, assertWithinRate } from "@/server/guard";
import { toErrorResponse } from "@/server/problem";
import { checkClaim } from "@/server/verdicts/check-claim";
import { readClaim } from "@/server/verdicts/claim-schema";

export const maxDuration = 300;

/**
 * Checks every deduction against the policy. Streams one JSON object a line:
 * `{ findings }` as they settle, then `{ done, failed }`.
 */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    assertWithinRate(request, "verdicts", 20, 10 * 60);
    const claim = await readClaim(request);
    await spendBudget("verdicts");

    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        let isOpen = true;
        request.signal.addEventListener("abort", () => (isOpen = false));
        await checkClaim(claim, (progress) => {
          if (isOpen) controller.enqueue(encoder.encode(`${JSON.stringify(progress)}\n`));
        });
        if (isOpen) controller.close();
      },
    });
    return new Response(stream, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-store, no-transform",
      },
    });
  } catch (error) {
    return toErrorResponse(error, "POST /api/verdicts");
  }
}
