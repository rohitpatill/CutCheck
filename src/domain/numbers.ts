/** Every number written in a text, without its grouping commas: "₹3,15,350" gives "315350". */
export function numbersIn(text: string): Set<string> {
  const found = text.match(/\d[\d,]*(?:\.\d+)*/g) ?? [];
  return new Set(found.map((number) => number.replaceAll(",", "")));
}

/** Numbers in `text` that do not appear in `source`. */
export function strayNumbers(text: string, source: string): string[] {
  const known = numbersIn(source);
  return [...numbersIn(text)].filter((number) => !known.has(number));
}
