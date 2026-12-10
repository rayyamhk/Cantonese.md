# Code Style Guide

> Single source of truth for coding conventions, naming rules, import order, and commit message format.

`pnpm lint` checks the rules marked _(lint)_. The project's own lint rules live in `eslint/`.

## Component Development

- **Primitive Components**: Always check for or add new primitives to `src/components/ui/` using Shadcn first.
- **Buttons and Links**: Use `Button` for what acts on the page, and `ButtonLink` for what leads to another page and looks like a button. A `Button` rendered as a link is announced as a button.
- **Naming**: Use PascalCase for components and camelCase for functions/variables.
- **Styling**: Prefer Tailwind classes. Use `cn()` utility from `@/lib/utils` for conditional classes.
- **Arrow Functions**: Always use arrow functions for component definitions and utility functions, except for Next.js pages. This includes components added from Shadcn, which often declare functions. _(lint)_

## Import Conventions

Use the `@/` alias for the `src/` directory. Group import statements in the following order _(lint)_:

1. **Node.js Built-ins:** `fs`, `path`, `process`, etc.
2. **External Packages:** `react`, `zod`, etc.
3. **Internal Alias:** `@/features/…`, `@/components/…`, `@/lib/…`, etc.
4. **Relative Imports:** `./`, `..`, etc.
5. **Side Effects:** `"@/styles/globals.css"`

Within each group, sort the imports alphabetically by what they import, whatever the case of the letters, so `../` comes before `./`. A package without a scope, such as `react`, goes before every package with one, such as `@tabler/icons-react`. Side effects keep their order, since it can matter. `pnpm lint --fix` sorts them.

## Addresses

- Get every on-site page address from `@/lib/addresses`; never build one by hand. _(lint: an `href`, `router.push` or `router.replace` that starts with `/`, other than a file in `/assets/`)_
- Get the address of a data file that the build writes, such as the idiom summaries, from `dataAddresses` in the same module.
- Get an address on GitHub, such as the repository, an entry's Markdown file or a new issue, from `githubAddresses` in the same module.

## Server and Browser

- A module that uses Node.js, such as to read files or the Git history, starts with `// Server only`, and is listed in `eslint/serverOnly.mjs`. A test checks that the two match.
- Everything else in `src/` runs in the browser, except the pages, the scripts and the tests, so it may only import the types of such a module, and nothing from Node.js. Use it in a page's `getStaticProps` or in a script instead. _(lint)_

## Folders and Tests

- Put code in the folder of its feature in `src/features/`, in `pages/`, `components/`, `hooks/` or `lib/` by its kind. Put components that several features use in `src/components/` (Shadcn primitives in `src/components/ui/`), and logic in `src/lib/`. Code there imports no feature, not even its types _(lint)_: what frames every page, and so imports the search and the theme, is the `appShell` feature.
- Only tests, and the helpers in `src/testing/`, import from `src/testing/`, so that no mock reaches the site. Only the scripts import a script, as they run in Node.js, outside the site: what both a script and the site need belongs to a feature or to `src/lib/`. _(lint)_
- Name the files of a page after its component: `IdiomListPage.tsx` gets its SEO from `IdiomListPageSeo.ts` and its static props from `IdiomListPageStaticProps.ts`, one of each for each page.
- Name what only serves idioms after them (`IdiomList`, `useIdiomList`), and don't make it generic over content types. See the [folder structure](./architecture.md#folder-structure).
- Put a unit test beside what it tests, as `<name>.test.ts` or `<name>.test.tsx`, so that every test file in `src/` and `eslint/` has a file of the same name beside it. Tests of the entries in `src/contents/` go in `tests/contents/`, and site and browser tests in `tests/site/` and `tests/browser/`.
- When the files in `components/` or `lib/` serve only one component or hook, group them with it in a folder named after it, with their tests, and add an `index.ts` that re-exports only that component or hook, and its types. Code outside the folder imports the folder; files inside import each other by their own paths. A test outside the folder may import a file inside it, such as a content test of `useSearch/entrySearch.ts`.
- Do not add any other barrel (`index.ts`) files: import every other module by its own path.

## Exports

- A page in `src/pages/` re-exports a page component from its feature as its **default export**, with its `getStaticProps` and `getStaticPaths`. A page that is only copy, such as `about-us`, keeps its content and declares its default export.
- Use **named exports** for all other components, page components included, hooks, and utilities.

## Jyutping Format

- Use **Jyutping only** — do not use Yale or other romanization systems.
- Format: lowercase syllables followed by tone numbers 1–6, separated by spaces (e.g., `jat1 go3 syun1 mui4`).
- One syllable per Chinese character of the text it reads, so `term: 一個酸梅` takes `termJyutping: jat1 go3 syun1 mui4`. Punctuation gets no syllable. `pnpm check` reports a missing or extra syllable.

## Commit Messages

We follow the [Conventional Commits](https://www.conventionalcommits.org/) specification for our commit messages. This helps us maintain a clean Git history.

| Prefix     | Purpose                                                               |
| :--------- | :-------------------------------------------------------------------- |
| `feat`     | A new feature                                                         |
| `fix`      | A bug fix                                                             |
| `docs`     | Documentation only changes                                            |
| `style`    | Changes that do not affect the meaning of the code (formatting, etc.) |
| `refactor` | A code change that neither fixes a bug nor adds a feature             |
| `perf`     | A code change that improves performance                               |
| `test`     | Adding missing tests or correcting existing tests                     |
| `chore`    | Changes to the build process or auxiliary tools and libraries         |

### Examples

```bash
feat: add idiom recommendation section to detail page
fix: resolve jyutping regex failing on single character terms
```
