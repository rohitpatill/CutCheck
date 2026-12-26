"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { errorKey } from "@/client/api";
import { checkClaim } from "@/client/check-claim";
import type { Verdicts } from "@/components/case/case-view";
import type { Claim } from "@/domain/claim";
import type { Finding } from "@/domain/verdict";

/** Holds the verdicts for one claim, and asks again only when the claim changes. */
export function useVerdicts() {
  const [verdicts, setVerdicts] = useState<Verdicts>({ state: "checking", findings: [] });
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

    const findings: Finding[] = [];
    const update = (next: Verdicts) => {
      if (!current.signal.aborted) setVerdicts(next);
    };
    const retry = () => {
      checked.current = undefined;
      void run(claim);
    };

    update({ state: "checking", findings: [] });
    try {
      const failed = await checkClaim(claim, {
        signal: current.signal,
        onFindings: (arrived) => {
          findings.push(...arrived);
          update({ state: "checking", findings: [...findings] });
        },
      });
      if (failed === 0) update({ state: "done", findings });
      else update({ state: "failed", findings, error: "case.incomplete", retry });
    } catch (error) {
      update({ state: "failed", findings, error: errorKey(error), retry });
    }
  }, []);

  return { verdicts, check };
}
