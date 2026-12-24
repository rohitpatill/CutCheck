/**
 * Rupee amounts are held as whole paise so that sums compare exactly.
 * Floating point rupees never leave this module's boundary functions.
 */
export type Paise = number & { readonly __unit: "paise" };

export const ZERO = 0 as Paise;

export function fromRupees(rupees: number): Paise {
  if (!Number.isFinite(rupees)) {
    throw new RangeError(`Not a rupee amount: ${rupees}`);
  }
  return Math.round(rupees * 100) as Paise;
}

export function sum(amounts: readonly Paise[]): Paise {
  return amounts.reduce<number>((total, amount) => total + amount, 0) as Paise;
}

export function subtract(from: Paise, amount: Paise): Paise {
  return (from - amount) as Paise;
}

const whole = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const withPaise = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Formats with Indian digit grouping: ₹1,57,850 or ₹1,57,850.50. */
export function formatRupees(amount: Paise): string {
  const absolute = Math.abs(amount);
  const digits = (absolute % 100 === 0 ? whole : withPaise).format(absolute / 100);
  return `${amount < 0 ? "−" : ""}₹${digits}`;
}

/** Finds rupee amounts written in running text: ₹2,000, Rs. 2,000 or INR 2000. */
export function rupeeAmounts(text: string): Paise[] {
  return [...text.matchAll(/(?:₹|\brs\.?|\binr)\s*(\d[\d,]*(?:\.\d+)?)/gi)].map((match) =>
    fromRupees(Number(match[1]!.replaceAll(",", ""))),
  );
}
