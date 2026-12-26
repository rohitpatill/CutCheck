"use client";

import { useSyncExternalStore } from "react";

/** Where the documents stand beside the findings instead of over them. */
const WIDE = "(min-width: 1024px)";

function subscribe(notify: () => void) {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

/** True on a laptop, false on a phone. The server assumes a laptop. */
export function useIsWide(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(WIDE).matches,
    () => true,
  );
}
