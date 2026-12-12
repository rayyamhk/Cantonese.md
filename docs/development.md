# Development Guide

> Single source of truth for local setup, build commands, and developer tooling.

## Requirements

- **Node.js:** `26.x` (pinned in `.nvmrc`)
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

## Build and Test Commands

| Command                         | Description                                                                                     |
| :------------------------------ | :---------------------------------------------------------------------------------------------- |
| `pnpm dev`                      | Start development server at `http://localhost:3000`                                             |
| `pnpm build`                    | Build the static export into `out/`                                                             |
| `pnpm start`                    | Serve the last build in `out/` at `http://localhost:4000`                                       |
| `pnpm check`                    | Run the same checks as CI, including the build, in the same order                               |
| `pnpm typecheck`                | Check the types of all TypeScript code, including tests                                         |
| `pnpm lint`                     | Run ESLint to check for code quality issues                                                     |
| `pnpm format`                   | Run Prettier to format the codebase                                                             |
| `pnpm format:check`             | Check the formatting without changing any file                                                  |
| `pnpm test:unit`                | Run the unit tests, which need only the code                                                    |
| `pnpm test:contents`            | Check the entries in `src/contents/`, such as that each one is valid                            |
| `pnpm test:site`                | Run the site tests, which check the last build in `out/`                                        |
| `pnpm test:browser`             | Run the browser tests, which open the last build in Chromium                                    |
| `pnpm test:coverage`            | Run the unit tests and report what they leave out, also as HTML in `coverage/`                  |
| `pnpm test:deployment <url>`    | Check a deployment's statuses and headers ([Deployment](./deployment.md#checks-after-a-deploy)) |
| `pnpm test:production <url>`    | Check that cantonese.md serves the build of the deployment at `<url>`                           |
| `pnpm gen:content <term>`       | Create the file of a new idiom                                                                  |
| `pnpm gen:api`                  | Generate API files to `public/api/`; fail if any entry has problems                             |
| `pnpm gen:api --skip-invalid`   | Same, but report problems and leave those entries out                                           |
| `pnpm gen:staticFiles`          | Generate static files to `public/`, include sitemap.xml, \_headers and \_redirects              |
| `pnpm update:ladders`           | Replace 粵拼Ladder's schedule with a year from today, keeping today's ladder                    |
| `pnpm update:readings <commit>` | Write 粵拼Ladder's readings from rime-cantonese's list at that commit and the syllable table    |

### Browser Tests

Each feature has its own file in `tests/browser/`, and every page is checked in `pages.test.ts`. `fixtures.ts` gives every test a page that never reaches other sites, and the errors that page reports; `helpers.ts` holds what several files share. The first run downloads Chromium, and so does the first run after Playwright was upgraded.

When a test fails, Playwright records a trace of it in `test-results/`, with every step, request and console message. For a failure in CI, download `browser-test-traces` from the run. This opens a trace, and needs Chrome or Edge on your computer:

```bash
pnpm exec playwright show-trace <path to trace.zip>
```

## Validation Checklist

Before you open a pull request, run `pnpm check`. It runs the same checks as CI, in the same order, and stops at the first one that fails.
