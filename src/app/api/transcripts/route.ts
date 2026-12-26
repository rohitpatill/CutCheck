import { spendBudget } from "@/server/budget";
import { assertSameOrigin, assertWithinRate } from "@/server/guard";
import { toErrorResponse } from "@/server/problem";
import { readRecording, transcribe } from "@/server/speech/listen";

export const maxDuration = 60;

/** Writes down a spoken question. The recording is not stored. */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    assertWithinRate(request, "transcripts", 20, 10 * 60);
    const recording = await readRecording(request);
    await spendBudget("transcript");
    return Response.json(
      { text: await transcribe(recording) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return toErrorResponse(error, "POST /api/transcripts");
  }
}
