# Development Guide

> Single source of truth for local setup, build commands, and developer tooling.

## Requirements

- **Node.js:** `26.x` (pinned in `.nvmrc`)
- **pnpm:** `12.x`

## Local Setup

1. **Fork and Clone:** Fork the repository and clone it to your local machine.

   ```bash
   git clone https://github.com/rayyamhk/Cantonese.md.git
   ```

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

| Command                              | Description                                                           |
| :----------------------------------- | :-------------------------------------------------------------------- |
| `pnpm dev`                           | Start development server at `http://localhost:3000`                   |
| `pnpm build`                         | Build the static export into `out/`                                   |
| `pnpm start`                         | Serve the last build in `out/` at `http://localhost:4000`             |
| `pnpm check`                         | Run the same checks as CI, including the build, in the same order     |
| `pnpm typecheck`                     | Check the types of all TypeScript code, including tests               |
| `pnpm lint`                          | Run ESLint to check for code quality issues                           |
| `pnpm format`                        | Run Prettier to format the codebase                                   |
| `pnpm format:check`                  | Check the formatting without changing any file                        |
| `pnpm test:unit`                     | Run the unit tests, which need only the code                          |
| `pnpm test:site`                     | Run the site tests, which check the last build in `out/`              |
| `pnpm test:browser`                  | Run the browser tests, which open the last build in Chromium          |
| `pnpm test:deployment <url>`         | Check that a deployment answers with the right statuses and headers   |
| `pnpm test:production <url>`         | Check that cantonese.md serves the build of the deployment at `<url>` |
| `pnpm gen:content <type> <fileName>` | Create a new entry template                                           |
| `pnpm gen:api`                       | Generate API files to `public/api/`; fail if any entry has problems   |
| `pnpm gen:api --skip-invalid`        | Same, but report problems and leave those entries out                 |
| `pnpm gen:staticFiles`               | Generate static files to `public/`, include sitemap.xml and \_headers |

### Browser Tests

Each feature has its own file in `src/tests/browser/`, such as `guessingGame.test.ts`, and every page is checked in `pages.test.ts`. What several files need, such as opening a page and the idioms to test with, is in `helpers.ts`; what one file needs stays in that file.

The first run downloads Chromium (about 110 MB, kept outside the project), and so does the first run after Playwright was upgraded.

When a test fails, Playwright records a trace of it in `test-results/`, with every step, request and console message. For a failure in CI, download `browser-test-traces` from the run. This opens a trace, and needs Chrome or Edge on your computer:

```bash
pnpm exec playwright show-trace <path to trace.zip>
```

### Deployment Test

CI runs `pnpm test:deployment` after every deployment, with its own `pages.dev` address, such as `https://abc123.cantonese-md.pages.dev`. It requests a few pages, the public JSON, `robots.txt`, `sitemap.xml`, a script, an image and an unknown address, and compares their status, content type and cache headers with those written out in [test-deployment.ts](../src/scripts/test-deployment.ts). It tries again for about a minute, then lists every difference. When you change the headers on purpose in [generate-staticFiles.ts](../src/scripts/generate-staticFiles.ts), change them there too.

It refuses `cantonese.md`: see [Deployment](./deployment.md) for why.

### Production Test

After a push to `main`, once both cache purges have finished, CI runs `pnpm test:production` with the address of the new deployment. It compares the build id of the home page, the list page and an entry page on `cantonese.md` with that of the deployment, and tries again for about a minute. Run it by hand only after the second purge (see [Check Production](./deployment.md#check-production)).

- **"still serves an old version"**: a Cloudflare server kept the old pages after both purges, so some readers get them. Re-run all jobs of the workflow on GitHub, which builds, deploys and purges again.
- **"could not check"**: `cantonese.md` did not answer with a page, for example with status 403 or 503. A 403 can mean that Cloudflare's bot protection now refuses requests from CI. Check the pages by hand in a browser; do not weaken the bot protection to make the test pass.

## Validation Checklist

Before marking a task as complete or submitting a PR, run `pnpm check`. It runs the same checks as CI, in the same order, and stops at the first one that fails.
