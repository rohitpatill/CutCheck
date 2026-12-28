import type { Claim, IsoDate } from "./claim";

interface Parts {
  year: number;
  month: number;
  day: number;
}

function parts(date: IsoDate): Parts {
  const [year = 0, month = 0, day = 0] = date.split("-").map(Number);
  return { year, month, day };
}

/** Whole months from one date to a later one. Null when the dates are the wrong way round. */
export function fullMonths(from: IsoDate, to: IsoDate): number | null {
  if (to < from) return null;
  const start = parts(from);
  const end = parts(to);
  const months = (end.year - start.year) * 12 + end.month - start.month;
  return end.day < start.day ? months - 1 : months;
}

/** Whole years from one date to a later one. */
export function fullYears(from: IsoDate, to: IsoDate): number | null {
  const months = fullMonths(from, to);
  return months === null ? null : Math.floor(months / 12);
}

/**
 * What the dates printed in the documents add up to: ages and length of cover.
 * Waiting periods and age conditions turn on these, and a model should not be
 * left to do the sums.
 */
export function datedFacts({ bill, policy }: Claim): string[] {
  const { dateOfBirth, firstInceptionDate } = policy.schedule;
  const admitted = bill.admissionDate;
  const facts: string[] = [];

  const ageAtEntry =
    dateOfBirth && firstInceptionDate ? fullYears(dateOfBirth, firstInceptionDate) : null;
  if (ageAtEntry !== null) {
    facts.push(
      `The insured person was ${ageAtEntry} years old on ${firstInceptionDate}, the date first insured.`,
    );
  }
  const ageAtAdmission = dateOfBirth && admitted ? fullYears(dateOfBirth, admitted) : null;
  if (ageAtAdmission !== null) {
    facts.push(
      `The insured person was ${ageAtAdmission} years old on ${admitted}, the date of admission.`,
    );
  }
  const cover = firstInceptionDate && admitted ? fullMonths(firstInceptionDate, admitted) : null;
  if (cover !== null) {
    facts.push(
      `On ${admitted}, the date of admission, the insured person had been covered for ${cover} full months, since ${firstInceptionDate}.`,
    );
  }
  return facts;
}
