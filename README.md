# CutCheck

Health insurers in India deducted ₹18,521 crore from claims in 2024–25 ([IRDAI Annual Report](https://irdai.gov.in/annual-reports), Table I.29). The person who gets the settlement letter is left with a table of cuts and one-line reasons.

CutCheck reads three documents together: the insurer's settlement letter, the hospital bill and the policy. It lists every deduction, checks that the figures agree to the paisa, and marks each deduction on the original page.

Built for the Sarvam Year-End Hackathon, track 03, Save More Money.

## What works today

- Upload a letter, bill and policy as PDF, JPG or PNG, or open the sample claim at `/sample`
- Every deduction with the insurer's reason and the clause it cited, or a note that none was given
- Four reconciliation checks between the letter and the bill
- Each deduction marked on the page it came from

Next: checking each deduction against the policy wording, a spoken explanation, and a dispute letter.

## Run it

Needs Node 22 and a [Sarvam API key](https://dashboard.sarvam.ai).

```sh
npm install
cp .env.example .env.local   # add your key
npm run dev
```

| Command                                | What it does                                                                                     |
| -------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `npm test`                             | Unit tests                                                                                       |
| `npm run typecheck` and `npm run lint` | Static checks                                                                                    |
| `npm run samples:build`                | Rebuilds the sample PDFs with a local Chrome or Edge                                             |
| `npm run samples:record`               | Reads the samples through a running server and fails if any figure differs from the ground truth |

## How it is built

```
src/domain      Claim model, money and reconciliation. Pure functions, no framework or network.
src/server      Sarvam client, document reading, signed job tokens, request guards.
src/app         Pages and one API route.
src/components  Upload, case and document viewer.
samples         The sample claim, its PDFs and the script that checks them.
```

Three rules shape the code:

1. **Models read, code calculates.** Sarvam Document AI turns pages into fields. Sums and comparisons use whole paise in `src/domain`.
2. **Model output is untrusted input.** Every field is validated. A value that cannot be read becomes "not known", never zero.
3. **Show the source.** Fields keep their page and position. When a scan is too poor to locate a line, the viewer outlines the area and says so.

### Sarvam Document AI

- **Extract** reads the letter, the bill and the policy schedule into fixed schemas, with positions.
- **Parse** reads the policy wording into passages that can be quoted and marked.

### Security and privacy

- The API key stays on the server. A nonce-based content security policy allows only our own scripts.
- CutCheck does not store documents. The browser holds a signed token for its own reading jobs, which expires after an hour.
- Files are checked by content and size, renamed before they are sent, and never logged.
- Sarvam processes the files and may keep them for up to 45 days.
- Rate limits are held in memory per server instance, so they slow abuse down but are not a hard quota.

## Sample data

The insurer, hospital, people and figures in the sample claim are invented.

CutCheck gives information about your documents. It is not legal advice.
