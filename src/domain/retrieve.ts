import type { PolicyPassage } from "./claim";
import { findClause } from "./quote";

/** A policy shorter than this goes to the model whole. About eight printed pages. */
const SHORT_POLICY = 24_000;
/** The most wording sent for one deduction, in characters. */
const MOST_TEXT = 30_000;
const MOST_MATCHES = 14;
const MOST_DEFINITIONS = 8;
/** The schedule with the person's own limits sits at the front. */
const SCHEDULE_PAGES = 3;
const MOST_FACTS = 120;

const COMMON = new Set(
  "the and for with that this from are was were has have not per any all due above under shall will may which such than its into upon other being been does only also your our you their they them his her".split(
    " ",
  ),
);

/** Words that policies use for the same thing as the insurer's letter. */
const RELATED: readonly (readonly [RegExp, string])[] = [
  [/room|rent|category|accommodation/, "room rent category accommodation eligibility"],
  [/proportion/, "proportionate proportion associated medical expenses"],
  [/co-?pay/, "co-payment copayment copay share"],
  [/reasonable|customary/, "reasonable customary charges prevailing"],
  [
    /non-?medical|consumable|non-?payable|not payable/,
    "non-medical consumables payable items annexure",
  ],
  [/limit|restrict|cap/, "limit sub-limit maximum restricted"],
  [/registration|admission|administrat/, "registration admission administrative charges"],
  [/exclu|waiting|pre-?existing/, "exclusion excluded waiting period pre-existing"],
];

const wordsOf = (text: string) =>
  text
    .toLowerCase()
    .split(/[^a-z-]+/)
    .filter((word) => word.length > 2 && !COMMON.has(word));

function searchWords(texts: readonly string[]): Set<string> {
  const joined = texts.join(" ").toLowerCase();
  const related = RELATED.flatMap(([pattern, words]) => (pattern.test(joined) ? [words] : []));
  return new Set(wordsOf([joined, ...related].join(" ")));
}

/** Terms a policy defines are printed with capitals: Associated Medical Expenses. */
function definedTerms(text: string): string[] {
  return text.match(/\b[A-Z][a-z]+(?: (?:of |and |the )?[A-Z][a-z]+){1,4}\b/g) ?? [];
}

const defines = (passage: PolicyPassage, term: string) =>
  new RegExp(`${term}["”']?\\s+(?:means|shall mean|refers to|is defined)`, "i").test(passage.text);

export interface Subject {
  /** What the insurer wrote about the deduction, and the bill charges it affects. */
  texts: readonly string[];
  citedClause: string | null;
}

/**
 * Picks the wording that can decide one deduction. A short policy is returned
 * whole. From a long one come the clause the insurer cited, the passages that
 * share the most telling words with the deduction, the definitions of the
 * terms those passages use, and the entries of the schedule. Order is kept.
 */
export function relevantPassages(
  passages: readonly PolicyPassage[],
  { texts, citedClause }: Subject,
): PolicyPassage[] {
  const length = passages.reduce((sum, { text }) => sum + text.length, 0);
  if (length <= SHORT_POLICY) return [...passages];

  const wanted = searchWords(texts);
  const words = passages.map(({ text }) => new Set(wordsOf(text)));
  const count = new Map<string, number>();
  for (const set of words) for (const word of set) count.set(word, (count.get(word) ?? 0) + 1);
  // A word found in few passages says more than one found everywhere.
  const weight = (word: string) => Math.log(1 + passages.length / (count.get(word) ?? 1));
  const scores = words.map((set) =>
    [...wanted].reduce((sum, word) => (set.has(word) ? sum + weight(word) : sum), 0),
  );

  const chosen = new Map<number, number>();
  const choose = (index: number, score: number) => {
    if (index < 0 || index >= passages.length) return;
    chosen.set(index, Math.max(score, chosen.get(index) ?? 0));
  };

  const cited = citedClause ? findClause(passages, citedClause) : null;
  if (cited) {
    const index = passages.indexOf(cited);
    // A clause often runs on into the next blocks of the page.
    for (const near of [index, index + 1, index + 2]) choose(near, Number.POSITIVE_INFINITY);
  }
  scores
    .map((score, index) => ({ score, index }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, MOST_MATCHES)
    .forEach(({ score, index }) => {
      choose(index, score);
      choose(index + 1, score / 2);
    });

  const terms = new Set([...chosen.keys()].flatMap((index) => definedTerms(passages[index]!.text)));
  let definitions = 0;
  for (const [index, passage] of passages.entries()) {
    if (definitions >= MOST_DEFINITIONS) break;
    if (chosen.has(index) || ![...terms].some((term) => defines(passage, term))) continue;
    choose(index, Number.MAX_VALUE);
    definitions += 1;
  }

  let facts = 0;
  for (const [index, passage] of passages.entries()) {
    if (passage.anchor.page > SCHEDULE_PAGES || facts >= MOST_FACTS) break;
    // Labels count too: "₹5,000 per day" means nothing without "Room Rent limit".
    if (passage.text.length > 200) continue;
    choose(index, Number.MAX_VALUE);
    facts += 1;
  }

  // Over the limit, the weakest matches go first.
  const ranked = [...chosen.entries()].sort((a, b) => b[1] - a[1]);
  const kept = new Set<number>();
  let text = 0;
  for (const [index] of ranked) {
    text += passages[index]!.text.length;
    if (text > MOST_TEXT && kept.size > 0) break;
    kept.add(index);
  }
  return passages.filter((_, index) => kept.has(index));
}
