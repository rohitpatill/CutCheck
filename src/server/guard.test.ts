import { describe, expect, it } from "vitest";
import { assertSameOrigin, assertWithinRate } from "./guard";

const request = (headers: Record<string, string>) =>
  new Request("https://cutcheck.test/api/documents", { headers });

describe("assertSameOrigin", () => {
  it("allows our own pages", () => {
    const own = { host: "cutcheck.test", origin: "https://cutcheck.test" };
    expect(() => assertSameOrigin(request(own))).not.toThrow();
  });

  it.each<Record<string, string>>([
    { host: "cutcheck.test", origin: "https://evil.test" },
    { host: "cutcheck.test", origin: "null" },
    { host: "cutcheck.test", "sec-fetch-site": "cross-site" },
  ])("blocks %j", (headers) => {
    expect(() => assertSameOrigin(request(headers))).toThrow(/other sites/);
  });
});

describe("assertWithinRate", () => {
  it("limits each client separately and resets after the window", () => {
    const first = request({ "x-forwarded-for": "10.0.0.1" });
    const second = request({ "x-forwarded-for": "10.0.0.2" });
    const hit = (from: Request, at: number) => assertWithinRate(from, "test", 2, 60, at);

    hit(first, 0);
    hit(first, 1);
    expect(() => hit(first, 2)).toThrow(/Too many/);
    expect(() => hit(second, 2)).not.toThrow();
    expect(() => hit(first, 60_000)).not.toThrow();
  });
});
