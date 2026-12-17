# Development Guide

> Local setup, the commands, and how to look into a failed browser test.

## Requirements

- **Node.js:** `26.x`, as in `.nvmrc`
- **pnpm:** `12.x`

## Local Setup

1. **Fork and Clone:** Fork the repository on GitHub and clone your fork.

2. **Install Dependencies:**

   ```bash
   pnpm install
   ```

3. **Start Development Server:**

   ```bash
   pnpm dev
   ```

   The site will be available at `http://localhost:3000`.

   It first generates `public/api/` from the entries. An entry with problems, such as an unfinished draft, is reported and left out, and its own page shows the problem.

   - **Entry pages** show your edits when you reload. A page you have just added may need a second reload.
   - **Cards and search** update when you restart `pnpm dev` or run `pnpm gen:api --skip-invalid`.

## Validation Checklist

Before you open a pull request, run `pnpm check`. It runs the same checks as CI, in the same order, and stops at the first one that fails.

`pnpm format` fixes the formatting, and `pnpm lint --fix` sorts the imports.

## Commands

### Run the Site

| Command      | Description                                                       |
| :----------- | :---------------------------------------------------------------- |
| `pnpm dev`   | Start the development server at `http://localhost:3000`           |
| `pnpm build` | Build the static site into `out/`; fail if any entry has problems |
| `pnpm start` | Serve the last build in `out/` at `http://localhost:4000`         |

### Check the Code

`pnpm check` runs the first seven in this order, and builds the site before `test:site`.

| Command                      | Description                                                                                     |
| :--------------------------- | :---------------------------------------------------------------------------------------------- |
| `pnpm typecheck`             | Check the types of all TypeScript code, including tests                                         |
| `pnpm lint`                  | Run ESLint                                                                                      |
| `pnpm format:check`          | Check the formatting without changing any file                                                  |
| `pnpm test:unit`             | Run the unit tests, which need only the code                                                    |
| `pnpm test:contents`         | Check the entries in `src/contents/`, and the data of the 粵拼 games                            |
| `pnpm test:site`             | Check the last build in `out/`                                                                  |
| `pnpm test:browser`          | Open the last build in Chromium                                                                 |
| `pnpm test:coverage`         | Run the unit tests and report what they leave out, also as HTML in `coverage/`                  |
| `pnpm test:deployment <url>` | Check a deployment's statuses and headers ([Deployment](./deployment.md#checks-after-a-deploy)) |
| `pnpm test:production <url>` | Check that cantonese.md serves the build of the deployment at `<url>`                           |

### Generate Files

`pnpm dev` and `pnpm build` run `gen:api` themselves, and `pnpm build` runs `gen:staticFiles` too.

| Command                         | Description                                                                                                      |
| :------------------------------ | :--------------------------------------------------------------------------------------------------------------- |
| `pnpm gen:content <term>`       | Create the file of a new idiom                                                                                   |
| `pnpm gen:api`                  | Write the idiom summaries to `public/api/`; fail if any entry has problems                                       |
| `pnpm gen:api --skip-invalid`   | Same, but report problems and leave those entries out                                                            |
| `pnpm gen:staticFiles`          | Write `sitemap.xml`, `_headers` and `_redirects` to `public/`                                                    |
| `pnpm update:ladders`           | Replace 粵拼Ladder's schedule with a year from today, keeping today's ladder                                     |
| `pnpm update:jyutdles`          | Replace Jyutdle's schedule with a year from today, keeping today's target                                        |
| `pnpm update:readings <commit>` | Write the syllable dictionary from rime-cantonese's list at that commit, keeping each syllable's shown character |
| `pnpm update:recordings`        | List the recorded syllables from the clips in `public/assets/jyutping/`, which Git ignores                       |

Read [粵拼Ladder](../src/features/jyutpingLadder/README.md) before running `update:ladders`, [Jyutdle](../src/features/jyutdle/README.md) before running `update:jyutdles`, and [The syllable dictionary](../src/features/jyutping/README.md#the-syllable-dictionary) before running `update:readings`.

## Browser Tests

What a reader does is tested in a file for each part of the site in `tests/browser/`, and every page is opened in `pages.test.ts`. `fixtures.ts` gives every test a page that never reaches other sites, the errors that page reports, and the clips of syllables it asks for (a test fails when one is not recorded); `helpers.ts` holds what several files share. The first run downloads Chromium, and so does the first run after Playwright was upgraded.

When a test fails, Playwright records a trace of it in `test-results/`, with every step, request and console message. For a failure in CI, download `browser-test-traces` from the run. This opens a trace, and needs Chrome or Edge on your computer:

```bash
pnpm exec playwright show-trace <path to trace.zip>
```
