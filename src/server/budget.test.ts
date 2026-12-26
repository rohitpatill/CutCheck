import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

async function load(variables: Record<string, string>) {
  vi.resetModules();
  for (const [name, value] of Object.entries(variables)) vi.stubEnv(name, value);
  return (await import("./budget")).spendBudget;
}

const configured = {
  SARVAM_API_KEY: "key",
  SUPABASE_URL: "https://project.test",
  SUPABASE_KEY: "public",
  BUDGET_TOKEN: "token",
  DAILY_BUDGET: "",
};

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("spendBudget", () => {
  it("charges the step's cost against the default limit", async () => {
    vi.mocked(fetch).mockResolvedValue(reply(true));
    await (
      await load(configured)
    )("policy");
    const [, init] = vi.mocked(fetch).mock.calls[0]!;
    expect(JSON.parse(init!.body as string)).toEqual({ token: "token", cost: 5, daily_limit: 150 });
  });

  it("refuses when the day's budget is gone", async () => {
    vi.mocked(fetch).mockResolvedValue(reply(false));
    await expect((await load(configured))("bill")).rejects.toMatchObject({ code: "daily_limit" });
  });

  it("goes ahead when the counter is down", async () => {
    vi.mocked(fetch).mockResolvedValue(reply({}, 503));
    await expect((await load(configured))("bill")).resolves.toBeUndefined();
  });

  it("does nothing when no counter is set up", async () => {
    await (
      await load({ ...configured, SUPABASE_URL: "" })
    )("bill");
    expect(fetch).not.toHaveBeenCalled();
  });
});
