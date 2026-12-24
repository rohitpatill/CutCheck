/** Prints the sample documents to public/samples. */
import path from "node:path";
import { hospitalBill, letter, policy } from "./documents.mjs";
import { printPdfs } from "./print.mjs";

await printPdfs(
  { letter, bill: hospitalBill, policy },
  path.resolve(import.meta.dirname, "../public/samples"),
);
