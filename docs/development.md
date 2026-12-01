# Development Guide

> Single source of truth for local setup, build commands, and developer tooling.

## Requirements

- **Node.js:** `26.x` (pinned in `.nvmrc`)
- **pnpm:** `12.x`

## Local Setup

1. **Fork and Clone:** Fork the repository and clone it to your local machine.

   ```bash
   git clone https://github.com/daimaruhk/Cantonese.md.git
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
| `pnpm typecheck`                     | Check the types of all TypeScript code, including tests               |
| `pnpm lint`                          | Run ESLint to check for code quality issues                           |
| `pnpm format`                        | Run Prettier to format the codebase                                   |
| `pnpm format:check`                  | Check the formatting without changing any file                        |
| `pnpm test`                          | Run the unit and integration tests, before or after a build           |
| `pnpm test:site`                     | Run the site tests, which check the last build in `out/`              |
| `pnpm gen:content <type> <fileName>` | Create a new entry template                                           |
| `pnpm gen:api`                       | Generate API files to `public/api/`; fail if any entry has problems   |
| `pnpm gen:api --skip-invalid`        | Same, but report problems and leave those entries out                 |
| `pnpm gen:staticFiles`               | Generate static files to `public/`, include sitemap.xml and \_headers |

## Validation Checklist

Before marking a task as complete or submitting a PR, ensure the following status checks pass:

```bash
pnpm typecheck      # Ensure the types are correct
pnpm lint           # Ensure code quality standards are met
pnpm format:check   # Ensure consistent code formatting
pnpm test           # Ensure unit tests and data validation pass
pnpm build          # Ensure the static build succeeds without errors
pnpm test:site      # Ensure the built pages are there and lead to each other
```
