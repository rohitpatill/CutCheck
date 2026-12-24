import "server-only";
import { z } from "zod";

const schema = z.object({
  SARVAM_API_KEY: z.string().trim().min(1, "SARVAM_API_KEY is not set. See .env.example."),
});

let cached: z.infer<typeof schema> | undefined;

/** Read lazily so that `next build` does not need secrets. */
export function env() {
  cached ??= schema.parse(process.env);
  return cached;
}
