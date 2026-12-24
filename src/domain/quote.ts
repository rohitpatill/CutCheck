import type { PolicyPassage } from "./claim";
import type { Quote } from "./verdict";

/** Ignores differences a reader would not see: spacing, case and quote marks. */
export function normalise(text: string): string {
  return text
    .normalize("NFKC")
    .replace(/[‘’“”"'`*]/g, "")
    .replace(/[‐‑–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

const MIN_QUOTE_LENGTH = 12;

/** Accepts a quote only if the policy really contains those words. */
export function verifyQuote(
  passages: readonly PolicyPassage[],
  passageId: string,
  text: string,
): Quote | null {
  const wanted = normalise(text);
  if (wanted.length < MIN_QUOTE_LENGTH) return null;
  const claimed = passages.find((passage) => passage.id === passageId);
  // Models sometimes name the wrong passage for a right quote, so look everywhere.
  const candidates = claimed ? [claimed, ...passages] : passages;
  const passage = candidates.find((candidate) => normalise(candidate.text).includes(wanted));
  return passage ? { passage, text: text.trim() } : null;
}

/** Finds the clause an insurer cited by its printed number, such as 3.2 or 3.2(a). */
export function findClause(
  passages: readonly PolicyPassage[],
  cited: string,
): PolicyPassage | null {
  const number = cited.match(/\d+(?:\.\d+)*/)?.[0];
  if (!number) return null;
  const start = new RegExp(
    `^(?:clause|section)?\\s*${number.replaceAll(".", "\\.")}(?![.\\d]*\\d)`,
  );
  return passages.find((passage) => start.test(normalise(passage.text))) ?? null;
}
