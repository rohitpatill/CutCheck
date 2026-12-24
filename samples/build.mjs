/** Prints the sample documents to public/samples with a local Chrome or Edge. */
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { hospitalBill, letter, policy } from "./documents.mjs";

const run = promisify(execFile);
const browser = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].find((candidate) => candidate && existsSync(candidate));
if (!browser) throw new Error("Set CHROME_PATH to a Chrome or Edge executable.");

const output = path.resolve(import.meta.dirname, "../public/samples");
const work = await mkdtemp(path.join(tmpdir(), "cutcheck-samples-"));
await mkdir(output, { recursive: true });

await Promise.all(
  Object.entries({ letter, bill: hospitalBill, policy }).map(async ([name, html]) => {
    const source = path.join(work, `${name}.html`);
    const target = path.join(output, `${name}.pdf`);
    await writeFile(source, html);
    await run(browser, [
      "--headless=new",
      "--disable-gpu",
      "--no-pdf-header-footer",
      `--user-data-dir=${path.join(work, name)}`,
      `--print-to-pdf=${target}`,
      pathToFileURL(source).href,
    ]);
    console.log(`${name}.pdf`, (await stat(target)).size, "bytes");
  }),
);
await rm(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
