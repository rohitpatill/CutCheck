import "server-only";
import type { Claim, DocumentKind } from "@/domain/claim";
import type { Finding } from "@/domain/verdict";
import recorded from "./sample-claim.json";

/** The stored result of a real reading of public/samples. See samples/record.mjs. */
const sample = recorded as unknown as { claim: Claim; findings: Finding[] };
export const sampleClaim = sample.claim;
export const sampleFindings = sample.findings;

export const sampleFiles: Record<DocumentKind, string> = {
  letter: "/samples/letter.pdf",
  bill: "/samples/bill.pdf",
  policy: "/samples/policy.pdf",
};
