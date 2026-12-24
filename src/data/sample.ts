import "server-only";
import type { Claim, DocumentKind } from "@/domain/claim";
import recorded from "./sample-claim.json";

/** The stored result of a real reading of public/samples. See samples/record.mjs. */
export const sampleClaim = recorded as unknown as Claim;

export const sampleFiles: Record<DocumentKind, string> = {
  letter: "/samples/letter.pdf",
  bill: "/samples/bill.pdf",
  policy: "/samples/policy.pdf",
};
