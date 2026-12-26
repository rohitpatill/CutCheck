import { beforeAll, expect, it } from "vitest";
import { sign } from "../signing";
import { isSignedAnswer, signAnswer } from "./signature";

beforeAll(() => {
  process.env.SARVAM_API_KEY = "test-key";
});

it("accepts only the text and language that were signed", () => {
  const signature = signAnswer("hi", "जवाब");
  expect(isSignedAnswer("hi", "जवाब", signature)).toBe(true);
  expect(isSignedAnswer("hi", "कुछ और", signature)).toBe(false);
  expect(isSignedAnswer("mr", "जवाब", signature)).toBe(false);
  expect(isSignedAnswer("hi", "जवाब", "")).toBe(false);
});

it("does not accept a signature made for another purpose", () => {
  const body = JSON.stringify(["en", "text"]);
  expect(isSignedAnswer("en", "text", sign("job-token", body))).toBe(false);
});
