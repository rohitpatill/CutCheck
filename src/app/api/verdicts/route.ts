import { spendBudget } from "@/server/budget";
import { assertSameOrigin, assertWithinRate } from "@/server/guard";
import { toErrorResponse } from "@/server/problem";
import { checkClaim } from "@/server/verdicts/check-claim";
import { readClaim } from "@/server/verdicts/claim-schema";

export const maxDuration = 60;

/** Checks every deduction against the policy and returns one finding for each. */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    assertWithinRate(request, "verdicts", 20, 10 * 60);
    const claim = await readClaim(request);
    await spendBudget("verdicts");
    const findings = await checkClaim(claim);
    return Response.json({ findings }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return toErrorResponse(error, "POST /api/verdicts");
  }
}
