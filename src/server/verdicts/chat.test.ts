import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { askForJson } from "./chat";

const completions = vi.hoisted(() => vi.fn());
vi.mock("../sarvam", () => ({ sarvam: () => ({ chat: { completions } }) }));

const reply = (content: string | null, finish_reason = "stop") => ({
  choices: [{ message: { content }, finish_reason }],
});
const ask = () => askForJson("test", z.object({ ok: z.boolean() }), { system: "", data: {} });

beforeEach(() => {
  completions.mockReset();
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

describe("askForJson", () => {
  it("reads JSON inside a Markdown fence", async () => {
    completions.mockResolvedValueOnce(reply('```json\n{"ok": true}\n```'));
    await expect(ask()).resolves.toEqual({ ok: true });
    expect(completions).toHaveBeenCalledTimes(1);
  });

  it("reasons again before it settles for an answer without", async () => {
    completions
      .mockResolvedValueOnce(reply(null, "length"))
      .mockResolvedValueOnce(reply(null, "length"))
      .mockResolvedValueOnce(reply('{"ok": false}'));
    await expect(ask()).resolves.toEqual({ ok: false });
    expect(completions.mock.calls.map(([request]) => request.reasoning_effort)).toEqual([
      "low",
      "low",
      null,
    ]);
  });

  it("asks without reasoning as soon as a reply takes too long", async () => {
    const slow = Object.assign(new Error("timeout"), { name: "SarvamAITimeoutError" });
    completions.mockRejectedValueOnce(slow).mockResolvedValueOnce(reply('{"ok": true}'));
    await expect(ask()).resolves.toEqual({ ok: true });
    expect(completions.mock.calls.map(([request]) => request.reasoning_effort)).toEqual([
      "low",
      null,
    ]);
  });

  it("gives up when every reply has the wrong shape", async () => {
    completions.mockResolvedValue(reply('{"ok": "maybe"}'));
    await expect(ask()).rejects.toThrow(/did not finish/);
    expect(completions).toHaveBeenCalledTimes(3);
  });
});
