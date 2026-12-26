"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { errorKey } from "@/client/api";
import { readDocument } from "@/client/read-document";
import type { DocumentKind, ReadDocument } from "@/domain/claim";
import type { MessageKey } from "@/i18n/messages/en";

export type Reading =
  | { state: "empty" }
  | { state: "uploading" | "reading"; file: File }
  | { state: "done"; file: File; document: ReadDocument }
  | { state: "failed"; file: File; error: MessageKey };

export type Readings = Record<DocumentKind, Reading>;

const EMPTY: Readings = {
  letter: { state: "empty" },
  bill: { state: "empty" },
  policy: { state: "empty" },
};

/** Reads each document independently, as soon as it is chosen. */
export function useReadings() {
  const [readings, setReadings] = useState(EMPTY);
  const controllers = useRef(new Map<DocumentKind, AbortController>());

  useEffect(() => {
    const active = controllers.current;
    return () => active.forEach((controller) => controller.abort());
  }, []);

  const start = useCallback(async (kind: DocumentKind, file: File) => {
    controllers.current.get(kind)?.abort();
    const controller = new AbortController();
    controllers.current.set(kind, controller);

    const update = (reading: Reading) => {
      if (!controller.signal.aborted) setReadings((all) => ({ ...all, [kind]: reading }));
    };

    update({ state: "uploading", file });
    try {
      const document = await readDocument(kind, file, {
        signal: controller.signal,
        onUploaded: () => update({ state: "reading", file }),
      });
      update({ state: "done", file, document });
    } catch (error) {
      update({ state: "failed", file, error: errorKey(error) });
    }
  }, []);

  return { readings, start };
}
