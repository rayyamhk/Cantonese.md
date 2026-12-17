# 2. Organize by feature, without a content type registry

Date: 2026-12-10

## Status

Accepted. Supersedes the part of [ADR 0001](./0001-content-types-own-their-pages.md) that keeps a shared data layer through the registry. Its decision that each content type owns its pages stands. [ADR 0004](./0004-split-jyutping-by-product.md) supersedes this ADR's list of features where it names `jyutping` and `games`.

## Context

ADR 0001 gave each content type its own pages, but kept `src/configurations/`: a registry and four maps keyed by content type (`renderers`, `searchProviders`, `seoProviders`, `templateProviders`), plus route handlers that take a content type. There is still only one content type, idioms, so each map has one key and each lookup is a function call with a layer of indirection. The maps also assume what every future content type has: `renderers` asks each one for a card, a search card and the titles of its suggestions. That is the shared template of ADR 0001 again, one level down.

The folders split code by kind (`components/`, `hooks/`, `lib/`, `configurations/`) and keep the tests apart in `src/tests/`. One feature, such as the guessing game, is spread over five folders and its tests over three more.

## Decision

**No registry until a second content type exists.** `src/configurations/`, the `ContentType` union and the `contentType` field of entry summaries go. Nor is code generic over content types: reading and validating the markdown, sorting, pages and suggestions, and search matching all work on idioms, with idiom types and idiom names (`createIdiomEntries`, `IdiomList`, `useIdiomList`, `IdiomSuggestions`). Code that spans content types today (search, the sitemap, `gen:api`, the header) imports from idioms directly. `addresses` stays the only place for addresses, with addresses of idioms instead of addresses of a content type. Public addresses and `/api/idioms.json` don't change.

**Folders by feature.** Code lives in `src/features/<feature>/`, split by kind inside the feature: `pages/` (each page component with its `<Page>Seo.ts` and `<Page>StaticProps.ts`), `components/`, `hooks/` and `lib/`, each only where the feature has some. The features are `idioms` (with its guessing game, and the reading and selection of entries, since idioms are the only entries), `jyutping` (the page at `/jyutping`, which can hold more than its practice game), `games` (what both games share), `search`, `theme`, `home`, and `appShell` (the layout that frames every page, whose header holds the search and the theme switch). Components that no one feature owns, such as `Section`, live in `src/components/`, with the Shadcn primitives in `src/components/ui/`, and logic that no one feature owns in `src/lib/`. Neither imports a feature, and a lint rule checks it, so the features build on them and never the other way round. Entries stay in `src/contents/`.

**Pages stay thin.** Next.js makes a route of every file in `src/pages/`, so a page only re-exports a page component and its `getStaticProps` from a feature, and the page's tests sit beside that component. Pages that are only copy, with no logic and no tests (`about-us`, `contribute`), keep it in the page file.

**Tests beside the code.** Unit and integration tests sit beside what they test as `<name>.test.ts(x)`, including the tests of the lint rules in `eslint/`. Tests of the entries in `src/contents/`, of the built site and in the browser test no one module, so they live in a top-level `tests/` (`tests/contents/`, `tests/site/`, `tests/browser/`). A test file always has the code it tests beside it, or sits in `tests/`. Shared test helpers live in `src/testing/`.

**No barrel files, except for a component's or hook's own folder.** Features import each other's files directly, such as `@/features/idioms/lib/entrySelection`. An `index.ts` that re-exported a module that only runs at build time would let a component pull it into the browser, past the lint rule that stops it. The one exception is a component or hook grouped in a folder with the files only it uses, such as `src/features/appShell/components/Layout/`: its `index.ts` re-exports that component or hook alone, which runs in the browser anyway.

## When a second content type arrives

Look at what the two content types really share, then generalize only that. Start from the code that spans content types (search, the sitemap, `gen:api`, the header), which is where a list of content types first earns its place. Don't bring back a map that every content type must fill in. A content test fails when a folder other than `idioms` appears in `src/contents/`, to point here.

## Consequences

- A feature, its logic and its tests are in one folder.
- Adding a content type is a design decision again, not a checklist of maps to fill in.
- The generic modules take their inputs as arguments, so their tests don't depend on idioms.
- `docs/content-management.md`, the tutorial for the registry, goes. How to add an entry moves to `CONTRIBUTING.md`.
- Moving every file breaks the history of `git blame` that doesn't follow renames, once.
