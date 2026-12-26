import { afterEach, describe, expect, it, vi } from "vitest";
import type { Claim } from "@/domain/claim";
import type { Finding } from "@/domain/verdict";
import { checkClaim } from "./check-claim";

const finding = (deductionId: string) => ({ deductionId }) as Finding;

/** Sends the text in pieces that do not line up with the lines. */
function respond(text: string, size = 7) {
  const bytes = new TextEncoder().encode(text);
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (let at = 0; at < bytes.length; at += size)
        controller.enqueue(bytes.slice(at, at + size));
      controller.close();
    },
  });
  vi.stubGlobal("fetch", async () => new Response(body));
}

async function check() {
  const seen: string[] = [];
  const result = await checkClaim({} as Claim, {
    signal: new AbortController().signal,
    onFindings: (findings) => seen.push(...findings.map(({ deductionId }) => deductionId)),
  }).catch((error: unknown) => error);
  return { seen, result };
}

afterEach(() => vi.unstubAllGlobals());

describe("checkClaim", () => {
  it("passes findings on as they arrive, however the stream is cut up", async () => {
    respond(
      `${JSON.stringify({ findings: [finding("कटौती-1")] })}\n${JSON.stringify({
        findings: [finding("b"), finding("c")],
      })}\n${JSON.stringify({ done: true, failed: 1 })}\n`,
    );
    await expect(check()).resolves.toEqual({ seen: ["कटौती-1", "b", "c"], result: 1 });
  });

  it("reports a stream that stopped early, after passing on what arrived", async () => {
    respond(`${JSON.stringify({ findings: [finding("a")] })}\n`);
    const { seen, result } = await check();
    expect(seen).toEqual(["a"]);
    expect(result).toMatchObject({ key: "error.offline" });
  });
});
