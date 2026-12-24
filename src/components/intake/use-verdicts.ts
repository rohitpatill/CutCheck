"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { checkClaim } from "@/client/check-claim";
import type { Verdicts } from "@/components/case/case-view";
import type { Claim } from "@/domain/claim";

/** Holds the verdicts for one claim, and asks again only when the claim changes. */
export function useVerdicts() {
  const [verdicts, setVerdicts] = useState<Verdicts>({ state: "checking" });
  const checked = useRef<string>(undefined);
  const controller = useRef<AbortController>(undefined);

  useEffect(() => () => controller.current?.abort(), []);

  const check = useCallback(async function run(claim: Claim): Promise<void> {
    const key = JSON.stringify(claim);
    if (checked.current === key) return;
    checked.current = key;
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;

    setVerdicts({ state: "checking" });
    try {
      const findings = await checkClaim(claim, current.signal);
      if (!current.signal.aborted) setVerdicts({ state: "done", findings });
    } catch (error) {
      if (current.signal.aborted) return;
      checked.current = undefined;
      const message = error instanceof Error ? error.message : "Something went wrong.";
      setVerdicts({ state: "failed", message, retry: () => void run(claim) });
    }
  }, []);

  return { verdicts, check };
}
