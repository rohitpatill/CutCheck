import "server-only";
import { z } from "zod";
import { Problem } from "../problem";
import { sarvam } from "../sarvam";

/** Replies can wrap the JSON in a Markdown fence. */
function parseJson(content: string): unknown {
  return JSON.parse(content.slice(content.indexOf("{"), content.lastIndexOf("}") + 1));
}

const ATTEMPTS = ["low", "low", null] as const;

/**
 * Asks Sarvam 105B for JSON of a fixed shape and validates the reply. The model
 * sometimes reasons until its tokens run out. Another try usually works, and an
 * answer without reasoning is much weaker, so that is only the last resort.
 *
 * The shape is described in the prompt instead of `response_format`: enforcing a
 * schema stops the model from reasoning first, which made its answers much worse.
 */
export async function askForJson<T extends z.ZodType>(
  name: string,
  schema: T,
  { system, data }: { system: string; data: unknown },
): Promise<z.infer<T>> {
  const shape = JSON.stringify(z.toJSONSchema(schema, { target: "draft-7" }));

  for (const reasoning of ATTEMPTS) {
    const response = await sarvam()
      .chat.completions({
        model: "sarvam-105b",
        messages: [
          {
            role: "system",
            content: `${system}\n\nReply with only a JSON object that matches this JSON Schema:\n${shape}`,
          },
          { role: "user", content: JSON.stringify(data) },
        ],
        temperature: 0.3,
        // The API turns reasoning off with null and rejects the SDK's own "none".
        reasoning_effort: reasoning as "low",
        max_tokens: 10_000,
      })
      .catch((error: unknown) => {
        // The SDK retries failed requests, but not a reply that breaks off half way.
        if (error instanceof TypeError) return null;
        throw error;
      });
    const choice = response?.choices[0];
    try {
      return schema.parse(parseJson(choice?.message.content ?? ""));
    } catch {
      console.warn("chat_reply_invalid", { name, reasoning, finish: choice?.finish_reason });
    }
  }
  throw new Problem("reader_unavailable", 502, "The policy check did not finish. Try again.");
}
