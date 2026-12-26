import { beforeEach, describe, expect, it, vi } from "vitest";
import { sampleClaim, sampleFindings } from "@/data/sample";
import { toDigest } from "@/domain/digest";
import { answerQuestion } from "./answer";

const completions = vi.fn();
const create = vi.fn();
vi.mock("../sarvam", () => ({
  sarvam: () => ({ chat: { completions }, decisions: { create } }),
}));

const digest = toDigest(sampleClaim, sampleFindings);
const reply = (content: string) => ({ choices: [{ message: { content } }] });
const written = (answer: string, cut_ids: string[] = []) =>
  reply(JSON.stringify({ can_answer: true, answer, cut_ids }));
const scores = (values: Record<string, number>) => ({
  answers: Object.fromEntries(
    Object.entries(values).map(([name, noul]) => [name, { type: "noul", noul }]),
  ),
});
const SOUND = { supported: 0.9, unsupported: 0.1, on_topic: 0.9, off_topic: 0.1 };

beforeEach(() => {
  completions.mockReset();
  create.mockReset().mockResolvedValue(scores(SOUND));
});

describe("answerQuestion", () => {
  it("passes on a sound answer and only cuts that exist", async () => {
    completions.mockResolvedValue(
      written("The insurer cut ₹34,500 for implants.", ["deduction-4", "made-up"]),
    );
    await expect(answerQuestion(digest, "Why?", "en")).resolves.toEqual({
      text: "The insurer cut ₹34,500 for implants.",
      cutIds: ["deduction-4"],
    });
  });

  it("drops an answer with a number that is not in the claim", async () => {
    completions.mockResolvedValue(written("You can ask for ₹45,150."));
    await expect(answerQuestion(digest, "How much?", "en")).resolves.toBeNull();
    expect(create).not.toHaveBeenCalled();
  });

  it("writes an answer again, with reasoning, when the quick one does not pass", async () => {
    completions
      .mockResolvedValueOnce(written("Question deduction-4 first."))
      .mockResolvedValueOnce(written("Question the implants cut first.", ["deduction-4"]));
    await expect(answerQuestion(digest, "Which?", "en")).resolves.toEqual({
      text: "Question the implants cut first.",
      cutIds: ["deduction-4"],
    });
    expect(completions.mock.calls.map(([request]) => request.reasoning_effort)).toEqual([
      null,
      "low",
    ]);
  });

  it("declines only after a second look", async () => {
    completions.mockResolvedValue(
      reply(JSON.stringify({ can_answer: false, answer: "", cut_ids: [] })),
    );
    await expect(answerQuestion(digest, "Will I win?", "en")).resolves.toBeNull();
    expect(completions).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["the facts do not support", { ...SOUND, supported: 0.1, unsupported: 0.9 }],
    ["does not fit the question", { ...SOUND, on_topic: 0.4, off_topic: 0.9 }],
  ])("drops an answer that %s", async (_, values) => {
    completions.mockResolvedValue(written("Your policy allows this cut."));
    create.mockResolvedValue(scores(values));
    await expect(answerQuestion(digest, "Why?", "en")).resolves.toBeNull();
  });

  it("keeps the English when a translation loses an amount twice", async () => {
    const english = "The insurer cut ₹34,500 for implants.";
    completions
      .mockResolvedValueOnce(written(english))
      .mockResolvedValue(reply("बीमा कंपनी ने इम्प्लांट के पैसे काटे।"));
    await expect(answerQuestion(digest, "क्यों?", "hi")).resolves.toMatchObject({ text: english });
    expect(completions).toHaveBeenCalledTimes(3);
  });
});
