import type { Claim } from "@/domain/claim";
import type { Finding } from "@/domain/verdict";
import { callApi } from "./api";

/** Checks every deduction against the policy. */
export async function checkClaim(claim: Claim, signal: AbortSignal): Promise<Finding[]> {
  const { findings } = await callApi<{ findings: Finding[] }>("/api/verdicts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(claim),
    signal,
  });
  return findings;
}
