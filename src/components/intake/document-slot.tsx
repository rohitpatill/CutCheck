"use client";

import { type DragEvent, useId, useState } from "react";
import type { DocumentKind, ReadDocument } from "@/domain/claim";
import { useTranslate } from "@/i18n/provider";
import type { Translate } from "@/i18n/translate";
import type { Reading } from "./use-readings";

function status(t: Translate, reading: Reading): string {
  switch (reading.state) {
    case "empty":
      return t("intake.choose");
    case "uploading":
      return t("intake.uploading");
    case "reading":
      // A long document is read in parts, so the wait shows how far it is.
      return reading.parts > 1
        ? `${t("intake.reading")} ${reading.read}/${reading.parts}`
        : t("intake.reading");
    case "done":
      return t(`intake.${reading.document.kind}.found`, { count: size(reading.document) });
    case "failed":
      return t("intake.replace");
  }
}

function size(document: ReadDocument): number {
  switch (document.kind) {
    case "letter":
      return document.data.deductions.length;
    case "bill":
      return document.data.lines.length;
    case "policy":
      return document.data.passages.length;
  }
}

export function DocumentSlot({
  kind,
  reading,
  onFile,
  onRemove,
}: {
  kind: DocumentKind;
  reading: Reading;
  onFile: (file: File) => void;
  onRemove: () => void;
}) {
  const id = useId();
  const [isOver, setIsOver] = useState(false);
  const t = useTranslate();
  const isBusy = reading.state === "uploading" || reading.state === "reading";

  function drop(event: DragEvent) {
    event.preventDefault();
    setIsOver(false);
    const file = event.dataTransfer.files[0];
    if (file) onFile(file);
  }

  return (
    <label
      htmlFor={id}
      onDragOver={(event) => {
        event.preventDefault();
        setIsOver(true);
      }}
      onDragLeave={() => setIsOver(false)}
      onDrop={drop}
      className={`relative flex min-h-36 flex-col p-5 transition-colors has-focus-visible:outline-3 has-focus-visible:outline-ink ${
        isOver ? "bg-marker-soft" : "bg-sheet hover:bg-marker-soft/50"
      }`}
    >
      <input
        id={id}
        type="file"
        accept="application/pdf,image/png,image/jpeg"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
          event.target.value = "";
        }}
      />
      <span className="text-lg leading-snug font-semibold">{t(`intake.${kind}`)}</span>
      <span className="truncate text-sm text-ink-soft sm:whitespace-normal">
        {reading.state === "empty" ? t(`intake.${kind}.hint`) : reading.file.name}
      </span>
      {reading.state === "failed" && (
        <>
          <span className="mt-2 text-sm text-red" role="alert">
            {t(reading.error)}
          </span>
          <button
            type="button"
            onClick={() => onFile(reading.file)}
            className="mt-2 self-start text-sm font-semibold underline underline-offset-4"
          >
            {t("error.retry")}
          </button>
        </>
      )}
      <span className="mt-auto flex flex-wrap items-baseline justify-between gap-x-4 pt-4 text-sm font-semibold">
        <span
          role="status"
          className={`${reading.state === "done" ? "text-green" : "underline-offset-4"} ${
            reading.state === "empty" || reading.state === "failed" ? "underline" : ""
          }`}
        >
          {status(t, reading)}
        </span>
        {reading.state !== "empty" && (
          <button
            type="button"
            onClick={onRemove}
            className="-my-2 py-2 text-ink-soft underline underline-offset-4 hover:text-ink"
          >
            {t("intake.remove")}
          </button>
        )}
      </span>
      {isBusy && <span aria-hidden className="reading-bar absolute inset-x-0 bottom-0 h-1.5" />}
    </label>
  );
}
