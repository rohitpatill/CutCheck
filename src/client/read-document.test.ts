import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readDocument } from "./read-document";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const started = () => json({ token: "token" }, 202);
const reading = () => json({ status: "reading" });
const done = () => json({ status: "done", document: { kind: "bill", data: {} } });
const failed = (code: string, status: number) => json({ error: { code } }, status);
const dropped = () => {
  throw new TypeError("Failed to fetch");
};

function read(...replies: (() => Response)[]) {
  const fetch = vi.fn(async () => (replies.length > 1 ? replies.shift()! : replies[0]!)());
  vi.stubGlobal("fetch", fetch);
  const result = readDocument("bill", new File(["x"], "bill.pdf"), {
    signal: new AbortController().signal,
    onUploaded: () => {},
  }).catch((error: unknown) => error);
  return vi.runAllTimersAsync().then(() => result);
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("readDocument", () => {
  it("carries on after the connection drops for a moment", async () => {
    await expect(read(started, reading, dropped, dropped, done)).resolves.toMatchObject({
      kind: "bill",
    });
  });

  it("gives up when the connection stays down", async () => {
    await expect(read(started, dropped)).resolves.toMatchObject({ key: "error.offline" });
  });

  it("does not repeat a request that cannot succeed", async () => {
    await expect(read(started, () => failed("unreadable_document", 422))).resolves.toMatchObject({
      key: "error.unreadable_document",
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("does not upload twice", async () => {
    await expect(read(dropped)).resolves.toMatchObject({ key: "error.offline" });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
