import "server-only";
import type { DocumentKind } from "@/domain/claim";
import { env } from "./env";
import { Problem } from "./problem";

/** Rough cost of each step in Sarvam credits. The policy is read twice. */
const COST: Record<DocumentKind | "verdicts" | "speech" | "question" | "transcript", number> = {
  letter: 3,
  bill: 3,
  policy: 5,
  verdicts: 2,
  speech: 1,
  question: 1,
  transcript: 1,
};
const DEFAULT_DAILY_BUDGET = 150;

/**
 * Takes a step's cost from today's shared budget, or refuses it.
 *
 * If the counter itself cannot be reached the step goes ahead: the limits in
 * guard.ts still apply, and a short outage should not stop honest users.
 */
export async function spendBudget(step: keyof typeof COST): Promise<void> {
  const { SUPABASE_URL, SUPABASE_KEY, BUDGET_TOKEN, DAILY_BUDGET } = env();
  if (!SUPABASE_URL || !SUPABASE_KEY || !BUDGET_TOKEN) return;

  let isAllowed: unknown;
  try {
    const response = await fetch(new URL("/rest/v1/rpc/spend_budget", SUPABASE_URL), {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        token: BUDGET_TOKEN,
        cost: COST[step],
        daily_limit: DAILY_BUDGET ?? DEFAULT_DAILY_BUDGET,
      }),
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) throw new Error(`status ${response.status}`);
    isAllowed = await response.json();
  } catch (error) {
    console.error("budget_unavailable", { reason: error instanceof Error ? error.message : "?" });
    return;
  }

  if (isAllowed !== true) {
    throw new Problem(
      "daily_limit",
      429,
      "Today's free checks are used up. They start again at midnight. The sample claim still works.",
    );
  }
}
