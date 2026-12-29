# CutCheck

Health insurers in India deducted ₹18,521 crore from claims in 2024–25 ([IRDAI Annual Report](https://irdai.gov.in/annual-reports), Table I.29). The person who gets the settlement letter is left with a table of cuts and one-line reasons.

CutCheck reads three documents together: the insurer's settlement letter, the hospital bill and the policy. It compares every deduction with the policy's own wording and gives it one of four stamps:

| Stamp                           | Meaning                                                      |
| ------------------------------- | ------------------------------------------------------------ |
| **Contradicted by your policy** | The wording rules the cut out, or allows less than was taken |
| **Not explained**               | The insurer gave no clause, or no rates to support the cut   |
| **Can't tell**                  | It depends on something the documents do not say             |
| **Backed by your policy**       | The wording allows it and the amount is right                |

Each stamp comes with the letter row, the policy clause and the bill lines, cropped from the original pages.

**Try it: [cutcheck-seven.vercel.app](https://cutcheck-seven.vercel.app)**. The [sample claim](https://cutcheck-seven.vercel.app/sample) needs no files.

**Watch it: [a 96-second demo](https://cutcheck-seven.vercel.app/demo/cutcheck-demo.mp4)**, recorded on the live site. The only sound is the app reading a result aloud in Hindi.

Built for the Sarvam Year-End Hackathon, track 03, Save More Money.

## What works today

- The whole app in English and ten Indian languages: Hindi, Bengali, Marathi, Telugu, Tamil, Gujarati, Kannada, Malayalam, Odia and Punjabi. Add `?lang=ta` to a link to share it in a language
- Upload a letter, bill and policy as PDF, JPG or PNG, or open the sample claim at `/sample`
- A stamp for every deduction, with the reason and the policy's exact words
- The total that can be questioned, and a note when a co-payment would reduce it
- Proof from all three documents side by side, or marked on the full page
- Four checks that the letter and the bill agree to the paisa
- Long policies and heavy scans: files of up to 200 pages are read in parts of 20 pages and joined, and only the clauses that matter to a deduction go to the model
- The result, or any single cut, read aloud in all 11 languages
- Questions about the claim, spoken or typed, answered from the findings in the language they were asked in, with links to the proof
- A letter to the insurer, drafted from the findings, that asks it to pay or to give its basis for each cut that is not backed, with a copy in the reader's language and the dates that follow

## How often it is right

On 28 Dec 2026 we wrote three claims the app had never seen (`evals/cataract`, `evals/hip`, `evals/fracture`), fixed the right stamp for each of their 19 deductions first, and ran each claim once through the real reading and checking. Nothing was changed to fit them before the run.

|                                                       | CutCheck | A tool that questions every cut |
| ----------------------------------------------------- | -------- | ------------------------------- |
| Stamps right, of 19                                   | 12       | 11                              |
| Insurer accused when the policy backed the cut (of 8) | 0        | 8                               |
| Wrong cut passed as backed (of 11)                    | 0        | 0                               |
| Answered "Can't tell" when the documents did tell     | 7        | 0                               |

- Every figure was read correctly: all totals, all 36 bill lines, all 19 amounts and cited clauses.
- All 12 stamps where CutCheck took a side were right. Its 7 misses were all "Can't tell", so it failed by saying less, never by saying something false.
- What it could not yet decide: a limit spread over several bill lines, a limit applied with a wrong figure, a waiting period that had already ended, a clause cited for an item it does not cover, and two conditions that the schedule itself answers.
- After the run we fixed four of the seven: limits are now checked against the insurer's own billed figure, and ages and lengths of cover are worked out in code from the printed dates. The same three claims then gave 16 of 19, still with no wrong accusation. That second figure is not a blind result, because the fixes were made with these claims in view.
- This is a small test on documents we wrote ourselves, with clean print and invented insurers. It is not a measure on real insurers' letters, scans or handwriting. Changes made after this run may use these three claims, so they are no longer unseen.

Run it again with `npm run eval -- cataract` (then `hip`, `fracture`).

## Run it

Needs Node 22 and a [Sarvam API key](https://dashboard.sarvam.ai).

```sh
npm install
cp .env.example .env.local   # add your key
npm run dev
```

| Command                                | What it does                                                                                                                         |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `npm test`                             | Unit tests                                                                                                                           |
| `npm run typecheck` and `npm run lint` | Static checks                                                                                                                        |
| `npm run samples:build`                | Rebuilds the sample PDFs with a local Chrome or Edge                                                                                 |
| `npm run eval -- dengue`               | Runs a second, very different claim live and compares it with answers fixed in advance. Add `--reuse` to skip reading the PDFs again |
| `npm run eval:questions`               | Asks the sample claim questions with known answers, and some it must decline                                                         |
| `npm run samples:speech`               | Stores the sample claim's audio, so that it starts at once and costs nothing                                                         |
| `npm run samples:record`               | Reads the samples through a running server and fails if any figure or stamp differs from the ground truth                            |

## Deploy it

Import the repository in Vercel and set `SARVAM_API_KEY`. For a public link, also turn on the daily budget:

1. Run `supabase/migrations/0001_daily_budget.sql` in a Supabase project.
2. Choose a long random token and store its hash: `insert into private.budget_token (hash) values (sha256('your-token'));`
3. Set `SUPABASE_URL`, `SUPABASE_KEY` (the publishable key) and `BUDGET_TOKEN`.

## How it is built

```
src/domain      Claim model, money, reconciliation and the verdict rules. Pure functions, no framework or network.
src/server      Sarvam client, document reading, policy checks, voice, request guards.
src/app         Pages and five API routes.
src/i18n        Every sentence of the interface in 11 languages. A missing one fails the build.
src/components  Upload, case, voice and document viewer.
samples         The sample claim, its PDFs and the script that checks them.
evals           Claims used to test the engine, with their expected answers.
```

Six rules shape the code:

1. **Models read, code calculates.** Sarvam Document AI turns pages into fields. Sums and comparisons use whole paise in `src/domain`.
2. **Model output is untrusted input.** Every field is validated. A value that cannot be read becomes "not known", never zero.
3. **No claim without a quote.** Every quote is checked word for word against the policy. Two models must agree before a stamp says the policy allows or forbids a cut; otherwise it is "Can't tell". Saying that a policy contradicts the insurer needs the highest confidence.
4. **Quotes stay as printed.** The interface follows the reader's language. Words from the documents do not, because they are the proof.
5. **The voice says only what the screen shows.** Results are read from the same messages as the screen, never written by a model. An answer to a question is written by a model, so it has to pass two checks: every number must be in the claim, and a second model must agree that the findings support it. Otherwise CutCheck says that it does not know.
6. **The letter is filled in, not composed.** Its sentences are fixed and its figures and quotes come from the checked claim. It is translated paragraph by paragraph, and a paragraph whose figures do not survive stays in English.
7. **Show the source.** Fields keep their page and position. When a scan is too poor to locate a line, the viewer outlines the area and says so.

### Sarvam products

| Product              | Used for                                                                      |
| -------------------- | ----------------------------------------------------------------------------- |
| Document AI, Extract | Letter, bill and policy schedule into fixed fields, with positions            |
| Document AI, Parse   | Policy wording into passages that can be quoted and marked                    |
| Sarvam 105B          | Links deductions to bill lines, finds the deciding clauses, answers questions |
| Sarvam Prism         | Second opinion on each clause, each answer and each translated answer         |
| Bulbul               | Reads results and answers aloud, streamed so that it starts at once           |
| Saaras               | Writes down spoken questions                                                  |
| Sarvam Translate     | Puts the letter to the insurer into the reader's language                     |

### Security and privacy

- The API key stays on the server. A nonce-based content security policy allows only our own scripts.
- CutCheck does not store documents. The browser holds a signed token for its own reading jobs, which expires after an hour.
- Files are checked by content and size, renamed before they are sent, and never logged.
- Sarvam processes the files and may keep them for up to 45 days.
- A shared daily budget caps live checks, so a public link cannot run up the API bill. The database stores one number a day and no personal data.
- The speech route takes findings, or an answer the server has signed, so nobody can use it to read out other text. Recordings are sent to Sarvam to be written down and are not stored by CutCheck.
- Per-visitor rate limits are held in memory on each server instance, so they slow abuse down but are not a hard quota.

## Sample data

The insurer, hospital, people and figures in the sample claim are invented.

CutCheck gives information about your documents. It is not legal advice.
