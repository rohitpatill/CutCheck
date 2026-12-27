import "server-only";
import type { ReadDocument, ReadStatus } from "@/domain/claim";
import { SCHEDULE_PAGES, shiftPages } from "@/domain/parts";
import type { JobReference } from "../job-token";
import { Problem } from "../problem";
import { sarvam } from "../sarvam";
import { toBill, toLetter, toPassages, toSchedule } from "./map";
import { EXTRACT_SCHEMAS } from "./schemas";
import type { Upload } from "./upload";

const LANGUAGE = "en-IN";

/** The later parts of a long policy hold wording only, so their figures are not looked for. */
export const hasFigures = ({ kind, offset }: Pick<Upload, "kind" | "offset">) =>
  kind !== "policy" || offset < SCHEDULE_PAGES;

/**
 * Starts reading one part of a document and returns at once. The policy is
 * read twice: Extract for the schedule's figures and Parse for its wording
 * with positions.
 */
export async function startReading({ kind, offset, ...upload }: Upload): Promise<JobReference> {
  const docAi = sarvam().docAi;
  // A generic name: the user's file name can hold personal details.
  const file = () => [
    {
      data: upload.bytes,
      filename: `${kind}.${upload.extension}`,
      contentType: upload.contentType,
    },
  ];

  const [extract, parse] = await Promise.all([
    hasFigures({ kind, offset })
      ? docAi.extract({
          file: file(),
          schema: JSON.stringify(EXTRACT_SCHEMAS[kind]),
          language: LANGUAGE,
          output_format: "json",
          mode: "basic",
        })
      : null,
    kind === "policy" ? docAi.parse({ file: file(), language: LANGUAGE }) : null,
  ]);
  return { kind, offset, extractJob: extract?.job_id ?? null, parseJob: parse?.job_id ?? null };
}

async function isFinished(jobId: string): Promise<boolean> {
  const { status } = await sarvam().docAi.getStatus(jobId);
  switch (status.toLowerCase()) {
    case "completed":
    case "partially_completed":
      return true;
    case "failed":
    case "rejected":
      throw new Problem(
        "unreadable_document",
        422,
        "This file could not be read. Try a clearer copy.",
      );
    default:
      return false;
  }
}

async function extractResults(jobId: string) {
  const results = await sarvam().docAi.getResults(jobId);
  if (!("annotations" in results)) {
    throw new Problem(
      "reader_unavailable",
      502,
      "The document reader returned nothing. Try again.",
    );
  }
  return { result: results.result, annotations: results.annotations };
}

async function readResults(job: JobReference): Promise<ReadDocument> {
  // A part without figures maps like one where none were found.
  const { result, annotations } = job.extractJob
    ? await extractResults(job.extractJob)
    : { result: {}, annotations: {} };
  switch (job.kind) {
    case "letter":
      return { kind: "letter", data: toLetter(result, annotations) };
    case "bill":
      return { kind: "bill", data: toBill(result, annotations) };
    case "policy": {
      const passages = job.parseJob
        ? toPassages(await sarvam().docAi.getResults(job.parseJob))
        : [];
      return { kind: "policy", data: { schedule: toSchedule(result), passages } };
    }
  }
}

export async function checkReading(job: JobReference): Promise<ReadStatus> {
  const jobs = [job.extractJob, job.parseJob].filter((id) => id !== null);
  const finished = await Promise.all(jobs.map(isFinished));
  if (finished.includes(false)) return { status: "reading" };
  return { status: "done", document: shiftPages(await readResults(job), job.offset) };
}
