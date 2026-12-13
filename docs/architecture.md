# Technical Architecture

> The technology stack, where the code lives, and how the entries become pages.

## Core Technologies

- **Runtime**: Node 26, pnpm 12
- **UI**: Next.js 16 (Page Router, static export), React 19, TypeScript 6, Tailwind CSS 4, Shadcn UI with **Base UI** primitives and **Tabler** icons
- **Data**: Zod validates the entries at build time, and TanStack Query 5 loads the public JSON in the browser
- **Testing**: Vitest for the unit, content and site tests, Playwright for the browser tests

The site is fully static, which is why it uses the Page Router. Shadcn uses Base UI instead of Radix; add new primitives with the [Shadcn CLI](https://ui.shadcn.com/).

## Folder Structure

The code is organized by feature, and each test sits beside the code it tests (see the [style guide](./style-guide.md#folders-and-tests)).

```text
eslint/                  # The project's own lint rules, each with its test
public/api/              # The idiom summaries, written by the build, and the readings and schedule of 粵拼Ladder, checked in
src/
├── components/          # Components that no one feature owns, such as Section, CopyButton and Ruby
│   └── ui/              # The Shadcn primitives
├── contents/idioms/     # The entries: Markdown files with frontmatter
├── features/
│   ├── appShell/        # What frames every page: layout, header, footer, SEO tags
│   ├── idioms/          # Entries, schema, cards, the list and entry pages, the guessing game
│   ├── jyutping/        # The Jyutping practice, ladder and converter, the reference table
│   ├── games/           # What every game shares: rounds, best scores, mistake banks, focus, the end of a round
│   ├── search/          # The search bar and modal, and which entries match
│   ├── theme/           # The light and dark theme
│   └── home/            # The home page
├── lib/                 # Logic that no one feature owns: addresses, page SEO, the Jyutping format, loading to-jyutping
├── pages/               # Next.js routes, which re-export a page and its getStaticProps
├── scripts/             # Developer tooling: gen:content, gen:api, the local server, the deployment checks
├── styles/              # Global CSS and Tailwind configuration
└── testing/             # The setup, helpers and mocks of the unit tests
tests/
├── contents/            # Check the entries in src/contents
├── site/                # Check a build against the source
└── browser/             # Open a build in Chromium
```

Inside a feature, code is split into `pages/`, `components/`, `hooks/` and `lib/`, each only where the feature has some. A page `XPage.tsx` sits with `XPageSeo.ts` and `XPageStaticProps.ts`.

## How Entries Become Pages

Idioms are the only content type, and there is no code that is generic over content types. A test fails when another folder appears in `src/contents/`, so a second content type starts with a decision of its own.

**At build time**, only the build reads the Markdown files and the Git history:

- `src/features/idioms/lib/entries.ts` reads and validates every idiom: its schema, a unique `id`, a file name that matches its term, and an article. `pnpm gen:api`, and so `pnpm build`, fails and lists every problem; `pnpm dev` reports them and leaves those idioms out.
- `entryHistory.ts`, beside it, adds when each idiom was added and updated and who contributed, from Git. The build fails on an incomplete history, such as in a shallow clone.
- The pages, the sitemap and the public JSON in `public/api/` are made from those entries. Build code never reads the JSON back.

The readings that 粵拼Ladder accepts are checked in at `public/api/accepted-readings.json`, made from rime-cantonese's character list at one commit, the site's own additions and the characters in `ladderSyllables.ts`. No build makes them: a person runs `pnpm update:readings <commit>` and reviews the change. The list is under CC BY 4.0, not CC0, so the readings stay apart from the entries, and their credit is in the README and on 關於我哋. The character 粵拼Ladder shows for each syllable needs no build: a person keeps the table in `jyutping/lib/ladderSyllables.ts`, and a contents test checks it against the readings.

The ladder of each day is checked in at `public/api/ladder-schedule.json`. A person runs `pnpm update:ladders` to replace it with a year from that day. A change to the readings or the table can break a scheduled ladder: a contents test names the days, and [How 粵拼Ladder works](../src/features/jyutping/README.md#what-can-break-a-scheduled-ladder) says how to fix them.

**In the browser**, `useIdiomSummaries` loads the public JSON. The suggestions, the list, the search and both games work from it. 粵拼Ladder loads the readings and the schedule too, with `useDataFile`, and shows the ladder of the day in Hong Kong. 粵拼練習 loads the readings once its phrases have arrived, and never waits for them: they only tell another reading of a character from a mistake.

**Routes**: a file in `src/pages/` only re-exports a page component and its `getStaticProps` from its feature. Every idiom at `src/contents/idioms/<fileName>.md` gets a page at `/idioms/<fileName>`. Each static page also has an address in `staticPageAddresses` (`src/lib/addresses.ts`), which puts it in the sitemap; a test checks that the two match.

## Where Things Are Decided

Each of these is the only place that decides its concern, so a change there changes it everywhere.

| Concern                                                             | Module                                                       |
| :------------------------------------------------------------------ | :----------------------------------------------------------- |
| An idiom's frontmatter and types                                    | `src/features/idioms/lib/idiomSchema.ts`                     |
| The Jyutping format                                                 | `src/lib/jyutpingFormat.ts`                                  |
| Sorting entries, splitting them into pages, suggestions             | `src/features/idioms/lib/entrySelection.ts`                  |
| A list's order and page in its address                              | `src/features/idioms/lib/listAddress.ts`                     |
| Which entries match a search                                        | `src/features/search/hooks/useSearch/entrySearch.ts`         |
| Every page address, redirects, and the addresses of data and GitHub | `src/lib/addresses.ts`                                       |
| A page's title, description, canonical address and JSON-LD          | `src/lib/pageSeo.ts`, with each page's own `<Page>Seo.ts`    |
| Light or dark, run before the page paints                           | `src/features/theme/lib/theme.ts`                            |
| The rules of a round: up to 10 items, the score, the streak         | `src/features/games/lib/round.ts`                            |
| What goes in and out of a mistake bank (錯題庫)                     | `src/features/games/lib/mistakeBank.ts`                      |
| Running a game's rounds on the page, and saving the score and bank  | `src/features/games/hooks/useRounds/`                        |
| The rules of 估一估 and of 粵拼練習                                 | `idioms/lib/guessingGame.ts`, `jyutping/lib/jyutpingGame.ts` |
| The parts of a Jyutping syllable                                    | `jyutping/lib/syllableParts.ts`                              |
| The common mistakes in Jyutping, and why each is one                | `jyutping/lib/commonMistakes.ts`                             |
| The shortest routes between the syllables of 粵拼Ladder             | `jyutping/lib/ladderMap.ts`                                  |
| The rules of 粵拼Ladder                                             | `jyutping/lib/jyutpingLadder.ts`                             |
| Picking a ladder for the schedule of 粵拼Ladder                     | `jyutping/lib/ladderPicking.ts`                              |
| Which ladder 粵拼Ladder gives each day, and when a day begins       | `jyutping/lib/ladderSchedule.ts`                             |
| Which readings of a character 粵拼Ladder accepts                    | `jyutping/lib/acceptedReadings.ts`                           |
| The syllables of 粵拼Ladder, and the character it shows for each    | `jyutping/lib/ladderSyllables.ts`                            |
| Which readings typed in an entry a person must look up              | `jyutping/lib/readingCheck.ts`                               |
| What 粵拼轉換器 makes of any text                                   | `jyutping/lib/jyutpingConversion.ts`                         |
| Loading to-jyutping, once for every page                            | `src/lib/jyutpingConverter.ts`, `jyutpingConverterQuery.ts`  |

Each game binds its own rules to the shared round, and loads its own items. The rest of what a module does is in its comments and tests.
