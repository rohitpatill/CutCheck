import { readingCost, spendBudget } from "@/server/budget";
import { checkReading, hasFigures, startReading } from "@/server/documents/reader";
import { readUpload } from "@/server/documents/upload";
import { assertSameOrigin, assertWithinRate } from "@/server/guard";
import { issueJobToken, readJobToken } from "@/server/job-token";
import { toErrorResponse } from "@/server/problem";

export const maxDuration = 60;

const noStore = { "Cache-Control": "no-store" };

/** Accepts one document, or one part of a long one, and starts reading it. Returns a token to poll with. */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    assertWithinRate(request, "upload", 60, 10 * 60);
    const upload = await readUpload(request);
    await spendBudget(readingCost(upload.kind, upload.pages, hasFigures(upload)));
    const job = await startReading(upload);
    return Response.json({ token: issueJobToken(job) }, { status: 202, headers: noStore });
  } catch (error) {
    return toErrorResponse(error, "POST /api/documents");
  }
}

/**
 * Returns `reading`, or `done` with the document's contents. The token travels
 * in a header because URLs end up in access logs.
 */
export async function GET(request: Request) {
  try {
    assertSameOrigin(request);
    assertWithinRate(request, "status", 900, 10 * 60);
    const token = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
    return Response.json(await checkReading(readJobToken(token)), { headers: noStore });
  } catch (error) {
    return toErrorResponse(error, "GET /api/documents");
  }
}
