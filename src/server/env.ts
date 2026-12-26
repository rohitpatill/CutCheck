import "server-only";
import { z } from "zod";

/** An empty value in a dashboard or .env file means "not set". */
const optional = <T extends z.ZodType>(type: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), type.optional());

const schema = z.object({
  SARVAM_API_KEY: z.string().trim().min(1, "SARVAM_API_KEY is not set. See .env.example."),
  SUPABASE_URL: optional(z.url()),
  SUPABASE_KEY: optional(z.string()),
  BUDGET_TOKEN: optional(z.string()),
  DAILY_BUDGET: optional(z.coerce.number().int().positive()),
});

let cached: z.infer<typeof schema> | undefined;

/** Read lazily so that `next build` does not need secrets. */
export function env() {
  cached ??= schema.parse(process.env);
  return cached;
}
