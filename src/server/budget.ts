import "server-only";
import type { DocumentKind } from "@/domain/claim";
import { env } from "./env";
import { Problem } from "./problem";

/** Rough cost of each step in Sarvam credits. */
const COST = {
  verdicts: 2,
  speech: 1,
  question: 1,
  transcript: 1,
  letter: 3,
};

/**
 * What reading a part of a document costs. Sarvam charges by the page: one
 * credit to pick out the figures and half a credit to read the wording.
 */
export function readingCost(kind: DocumentKind, pages: number, hasFigures: boolean): number {
  const perPage = (hasFigures ? 1 : 0) + (kind === "policy" ? 0.5 : 0);
  return Math.max(2, Math.ceil(pages * perPage));
}
const DEFAULT_DAILY_BUDGET = 150;

/**
 * Takes a step's cost, or a given number of credits, from today's shared budget, or refuses it.
 *
 * If the counter itself cannot be reached the step goes ahead: the limits in
 * guard.ts still apply, and a short outage should not stop honest users.
 */
export async function spendBudget(step: keyof typeof COST | number): Promise<void> {
  const { SUPABASE_URL, SUPABASE_KEY, BUDGET_TOKEN, DAILY_BUDGET } = env();
  if (!SUPABASE_URL || !SUPABASE_KEY || !BUDGET_TOKEN) return;

  let isAllowed: unknown;
  try {
    const response = await fetch(new URL("/rest/v1/rpc/spend_budget", SUPABASE_URL), {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        token: BUDGET_TOKEN,
        cost: typeof step === "number" ? step : COST[step],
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
