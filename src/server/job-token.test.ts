import { beforeAll, describe, expect, it } from "vitest";
import { issueJobToken, type JobReference, readJobToken } from "./job-token";
import { Problem } from "./problem";

const job: JobReference = {
  kind: "policy",
  offset: 20,
  extractJob: "01a2a99a-c739-7ce5-a65d-64c5f6c8ad65",
  parseJob: "20260707_6eb74174-e2c3-490d-afe5-d2e7e9e2b6c7",
};

beforeAll(() => {
  process.env.SARVAM_API_KEY = "test-key";
});

describe("job tokens", () => {
  it("round trips a job", () => {
    expect(readJobToken(issueJobToken(job))).toEqual(job);
  });

  it("rejects a token whose job was swapped", () => {
    const [body, signature] = issueJobToken(job).split(".");
    const payload = JSON.parse(Buffer.from(body!, "base64url").toString());
    payload.extractJob = "01a2a99a-0000-0000-0000-000000000000";
    const forged = Buffer.from(JSON.stringify(payload)).toString("base64url");
    expect(() => readJobToken(`${forged}.${signature}`)).toThrow(Problem);
  });

  it("rejects an expired token", () => {
    const issuedAt = Date.UTC(2026, 11, 25);
    const token = issueJobToken(job, issuedAt);
    expect(readJobToken(token, issuedAt + 59 * 60 * 1000)).toEqual(job);
    expect(() => readJobToken(token, issuedAt + 61 * 60 * 1000)).toThrow(Problem);
  });

  it.each(["", "abc", "a.b", "a.b.c"])("rejects malformed token %j", (token) => {
    expect(() => readJobToken(token)).toThrow(Problem);
  });
});
