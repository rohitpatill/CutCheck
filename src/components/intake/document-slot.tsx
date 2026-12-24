"use client";

import { type DragEvent, useId, useState } from "react";
import type { DocumentKind, ReadDocument } from "@/domain/claim";
import type { Reading } from "./use-readings";

const COPY: Record<DocumentKind, { title: string; hint: string }> = {
  letter: { title: "Settlement letter", hint: "From your insurer, showing what was deducted" },
  bill: { title: "Hospital bill", hint: "The final bill with every charge listed" },
  policy: { title: "Policy", hint: "The full document, including the schedule page" },
};

function count(quantity: number, noun: string): string {
  return `${quantity} ${noun}${quantity === 1 ? "" : "s"}`;
}

function found(document: ReadDocument): string {
  switch (document.kind) {
    case "letter":
      return `${count(document.data.deductions.length, "deduction")} found`;
    case "bill":
      return `${count(document.data.lines.length, "charge")} found`;
    case "policy":
      return `${count(document.data.passages.length, "passage")} read`;
  }
}

function status(reading: Reading): string {
  switch (reading.state) {
    case "empty":
      return "Choose file";
    case "uploading":
      return "Uploading";
    case "reading":
      return "Reading each line";
    case "done":
      return found(reading.document);
    case "failed":
      return "Choose another file";
  }
}

export function DocumentSlot({
  kind,
  reading,
  onFile,
}: {
  kind: DocumentKind;
  reading: Reading;
  onFile: (file: File) => void;
}) {
  const id = useId();
  const [isOver, setIsOver] = useState(false);
  const { title, hint } = COPY[kind];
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
      <span className="text-lg leading-snug font-semibold">{title}</span>
      <span className="truncate text-sm text-ink-soft sm:whitespace-normal">
        {reading.state === "empty" ? hint : reading.file.name}
      </span>
      {reading.state === "failed" && (
        <>
          <span className="mt-2 text-sm text-red" role="alert">
            {reading.message}
          </span>
          <button
            type="button"
            onClick={() => onFile(reading.file)}
            className="mt-2 self-start text-sm font-semibold underline underline-offset-4"
          >
            Try again
          </button>
        </>
      )}
      <span
        role="status"
        className={`mt-auto pt-4 text-sm font-semibold ${
          reading.state === "done" ? "text-green" : "underline-offset-4"
        } ${reading.state === "empty" || reading.state === "failed" ? "underline" : ""}`}
      >
        {status(reading)}
      </span>
      {isBusy && <span aria-hidden className="reading-bar absolute inset-x-0 bottom-0 h-1.5" />}
    </label>
  );
}
