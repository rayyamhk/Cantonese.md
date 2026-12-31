# Code Style Guide

> Coding conventions, naming, imports, folders and commit messages.

`pnpm lint` checks the rules marked _(lint)_. The project's own lint rules live in `eslint/`.

## Component Development

- **Primitives**: Look in `src/components/ui/` first. Add a missing one there with the Shadcn CLI.
- **Buttons and Links**: Use `Button` for what acts on the page, and `ButtonLink` for what leads to another page and looks like a button. A `Button` rendered as a link is announced as a button.
- **Text**: Use `Typography` for a paragraph or heading, not a bare `<p>` or `<h2>`, and pick the variant closest to it before adding classes. A `<span>` inside it, or a label in a row of a control, may stay plain.
- **Naming**: Use PascalCase for components and camelCase for functions/variables.
- **Styling**: Prefer Tailwind classes, and join conditional ones with `cn()` from `@/lib/utils`.
- **Arrow Functions**: Write every function as an arrow function, except in `src/pages/`. Shadcn often declares functions, so change those too. _(lint)_

## Import Conventions

Use the `@/` alias for `src/`. Put Node.js built-ins first, then packages, `@/` imports, relative imports, and side effects such as `@/styles/globals.css`, each group sorted alphabetically. `pnpm lint --fix` sorts them for you. _(lint)_

## Addresses

- Get every on-site page address from `@/lib/addresses`; never build one by hand. _(lint: an `href`, `router.push` or `router.replace` that starts with `/`, other than a file in `/assets/`)_
- The same module has `dataAddresses` for the files in `public/api/`, and `githubAddresses` for the repository, an entry's Markdown file or a new issue.

## Server and Browser

- A module that uses Node.js, such as to read files or the Git history, starts with `// Server only`, and is listed in `eslint/serverOnly.mjs`. A test checks that the two match.
- Everything else in `src/` runs in the browser, except the pages, the scripts, the tests and what only a Function uses, so it may only import the types of such a module, and nothing from Node.js. Use it in a page's `getStaticProps` or in a script instead. _(lint)_
- A file in `functions/` only re-exports a Function from `src/lib/`, and has no test beside it, as every file there becomes an address of the site. It and every file it leads to import only relative paths, and no package but for its types, because the deploy job installs none of the site's. _(lint: the imports)_

## Folders and Tests

- Put code in the folder of its feature in `src/features/`, in `pages/`, `components/`, `hooks/` or `lib/` by its kind. Put components that several features use in `src/components/` (Shadcn primitives in `src/components/ui/`), and logic in `src/lib/`. Code there imports no feature, not even its types. _(lint)_
- In the Jyutping family, imports go one way: the products (`jyutpingPractice`, `jyutpingConverter`, `jyutpingLadder`, `jyutdle`) import `games` and `jyutping`, `games` imports only `jyutping`, and `jyutping` imports no other feature ([ADR 0004](./adr/0004-split-jyutping-by-product.md)). _(lint)_
- Only tests, and the helpers in `src/testing/`, import from `src/testing/`, so that no mock reaches the site. Only the scripts import a script, as they run in Node.js, outside the site: what both a script and the site need belongs to a feature or to `src/lib/`. _(lint)_
- Name the files of a page after its component: `IdiomListPage.tsx`, `IdiomListPageSeo.ts`, `IdiomListPageStaticProps.ts`.
- Name what only serves idioms after them (`IdiomIndex`, `IdiomSuggestions`), and don't make it generic over content types.
- Put a unit test beside what it tests, as `<name>.test.ts(x)`, so that every test file in `src/` and `eslint/` has a file of the same name beside it. Tests that test no one module go in `tests/contents/`, `tests/site/` or `tests/browser/`.
- When some files serve only one component or hook, group them with it in a folder named after it, with an `index.ts` that re-exports only that component or hook.
- A `lib/` module that has grown into several files may become a folder named after it, with one `index.ts` that re-exports what the rest of the site uses. In either case, code outside the folder imports the folder, except a test or a file in `functions/`, which may import a file inside it. Add no other `index.ts` files.

## Exports

- A page in `src/pages/` re-exports a page component from its feature as its **default export**, with its `getStaticProps` and `getStaticPaths`. A page that is only copy, such as `about-us`, keeps its content and declares its default export.
- Use **named exports** for all other components, page components included, hooks, and utilities.

## Jyutping Format

- Use **Jyutping only** — do not use Yale or other romanization systems.
- Format: lowercase syllables followed by tone numbers 1–6, separated by spaces (e.g., `jat1 go3 syun1 mui4`).
- One syllable per Chinese character of the text it reads, so `term: 一個酸梅` takes `termJyutping: jat1 go3 syun1 mui4`. Punctuation gets no syllable. `pnpm check` reports a missing or extra syllable.

## Commit Messages

Follow [Conventional Commits](https://www.conventionalcommits.org/): `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `ci`, `perf` or `style`, then what the commit does, such as `fix: resolve jyutping regex failing on single character terms`. Each commit does one thing, so that it can be reviewed on its own.
