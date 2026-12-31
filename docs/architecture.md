# Technical Architecture

> The technology stack, where the code lives, and how the entries become pages.

## Core Technologies

- **Runtime**: Node 26, pnpm 12
- **UI**: Next.js 16 (Page Router, static export), React 19, TypeScript 6, Tailwind CSS 4, Shadcn UI with **Base UI** primitives and **Tabler** icons
- **Data**: Zod validates the entries at build time, and TanStack Query 5 loads the public JSON in the browser
- **Testing**: Vitest for the unit, content and site tests, Playwright for the browser tests

Every page is static, which is why the site uses the Page Router. The one thing that runs on a server is a Cloudflare Pages Function at `/api/tally`, which adds an event sent to it to a log in a D1 database ([ADR 0005](./adr/0005-log-events-with-a-function-and-a-database.md)).

Shadcn uses Base UI instead of Radix; add new primitives with the [Shadcn CLI](https://ui.shadcn.com/).

## Folder Structure

```text
eslint/                  # The project's own lint rules
functions/               # Cloudflare Pages Functions, each at the address of its path
migrations/              # The table of the event log
public/api/              # The data the browser loads
src/
├── components/          # Components that no one feature owns, such as Section, CopyButton and Ruby
│   └── ui/              # The Shadcn primitives
├── contents/idioms/     # The entries: Markdown files with frontmatter
├── features/            # See below
├── lib/                 # Logic that no one feature owns: addresses, page SEO, the Jyutping format, loading to-jyutping
├── pages/               # Next.js routes, which re-export a page and its getStaticProps
├── scripts/             # Developer tooling: generating files, the local server, the deployment checks
├── styles/              # Global CSS and Tailwind configuration
└── testing/             # The setup, helpers and mocks of the unit tests
tests/
├── contents/            # Check the entries and the checked-in data
├── site/                # Check a build against the source
└── browser/             # Open a build in Chromium
```

The code is organized by feature. Read a feature's README before you change it:

| Feature                                                            | What it holds                                                                   |
| :----------------------------------------------------------------- | :------------------------------------------------------------------------------ |
| [`appShell`](../src/features/appShell/README.md)                   | What frames every page: header, footer, SEO tags. How to add a page             |
| [`idioms`](../src/features/idioms/README.md)                       | Reading and checking entries, the list and entry pages, 估一估                  |
| [`jyutping`](../src/features/jyutping/README.md)                   | What the Jyutping products share, and 粵拼對照表. Its README says what it holds |
| [`games`](../src/features/games/README.md)                         | What every game shares: rounds, best scores, mistake banks, the daily game      |
| [`jyutpingConverter`](../src/features/jyutpingConverter/README.md) | 粵拼轉換器                                                                      |
| [`jyutpingPractice`](../src/features/jyutpingPractice/README.md)   | 粵拼練習, with its warm-up                                                      |
| [`jyutpingLadder`](../src/features/jyutpingLadder/README.md)       | 粵拼Ladder                                                                      |
| [`jyutdle`](../src/features/jyutdle/README.md)                     | Jyutdle                                                                         |
| [`search`](../src/features/search/README.md)                       | The search dialog, and which entries match                                      |
| [`theme`](../src/features/theme/README.md)                         | Light and dark                                                                  |
| [`home`](../src/features/home/README.md)                           | The home page                                                                   |

Where new code and its tests go is in the [style guide](./style-guide.md#folders-and-tests).

## How Entries Become Pages

Idioms are the only content type, and no code is generic over content types ([ADR 0002](./adr/0002-organize-by-feature-without-a-content-type-registry.md)). A test fails when another folder appears in `src/contents/`, so a second content type starts with a decision of its own.

- **At build time**, the Markdown files and the Git history become the pages, the sitemap and `public/api/idioms.json`. The build stops if an entry has a problem, or if the Git history is incomplete, such as in a shallow clone. It never reads the JSON back.
- **In the browser**, the suggestions, the search, 估一估 and 粵拼練習 work from that JSON. See [Where idioms come from](../src/features/idioms/README.md#where-idioms-come-from).

Every idiom at `src/contents/idioms/<fileName>.md` gets a page at `/idioms/<fileName>`.

### Data That No Build Makes

Three files in `public/api/` are checked in. A person updates each with a script and reviews the change. [The syllable dictionary](../src/features/jyutping/README.md#the-syllable-dictionary), [粵拼Ladder](../src/features/jyutpingLadder/README.md#where-the-data-comes-from) and [Jyutdle](../src/features/jyutdle/README.md#where-the-data-comes-from) say how.

- **`syllables.json`** is the syllable dictionary: for each syllable, its shown character (or `null` when rare) and every character with that accepted reading. 粵拼Ladder and Jyutdle need it. 粵拼練習 uses it only to tell another reading of a character from a mistake, and never waits for it. It comes from rime-cantonese under CC BY 4.0, not CC0, so keep it apart from the entries, and keep its credit in the README and on 關於我哋.
- **`ladder-schedule.json`** has the ladder of each day.
- **`jyutdle-schedule.json`** has the daily target of Jyutdle (`pnpm update:jyutdles`).

One more checked-in list sits beside the code that uses it: **`src/lib/syllableAudio/recordedSyllables.json`**, the recorded syllables that 聽讀音 can say. It lists the clips hosted at cdn.cantonese.md, which do not change; a copy in `public/assets/jyutping/`, which Git ignores, serves them in development.

## Where Things Are Decided

Each of these is the only place that decides its concern, so a change there changes it everywhere. Paths start from `src/`.

| Concern                                                             | Module                                                  |
| :------------------------------------------------------------------ | :------------------------------------------------------ |
| Every page address, redirects, and the addresses of data and GitHub | `lib/addresses.ts`                                      |
| A page's title, description, canonical address and JSON-LD          | `lib/pageSeo.ts`, with each page's own `<Page>Seo.ts`   |
| The Jyutping format                                                 | `lib/jyutpingFormat.ts`                                 |
| Hong Kong calendar days                                             | `lib/hongKongDay.ts`                                    |
| Which events may be logged, whether one is sent, and what is kept   | `lib/tally/`                                            |
| Which audio plays, its pace, and a pause for a missing recording    | `lib/syllableAudio/`                                    |
| Loading to-jyutping, once for every page                            | `lib/jyutpingConverter.ts`, `jyutpingConverterQuery.ts` |
| An idiom's frontmatter and types                                    | `features/idioms/lib/idiomSchema.ts`                    |
| Sorting entries, and suggestions                                    | `features/idioms/lib/entrySelection.ts`                 |
| Which entries match a search                                        | `features/search/hooks/useSearch/entrySearch.ts`        |
| Light or dark, run before the page paints                           | `features/theme/lib/theme.ts`                           |
| The rules of a round: up to 10 items, the score, the streak         | `features/games/lib/round.ts`                           |
| What goes in and out of a mistake bank (錯題庫)                     | `features/games/lib/mistakeBank.ts`                     |
| Running a game's rounds on the page, and saving the score and bank  | `features/games/hooks/useRounds/`                       |
| The rules of 估一估                                                 | `features/idioms/lib/guessingGame.ts`                   |
| The rules of 粵拼練習                                               | `features/jyutpingPractice/lib/jyutpingGame.ts`         |
| The rules of 粵拼Ladder                                             | `features/jyutpingLadder/lib/jyutpingLadder.ts`         |
| The rules of Jyutdle                                                | `features/jyutdle/lib/jyutdle.ts`                       |
| Day numbers, countdowns and daily schedule lookup                   | `features/games/lib/dailySchedule.ts`                   |
| What a daily game keeps in the browser, and under which keys        | `features/games/lib/dailyGame.ts`                       |
| When a daily game logs its start and its end                        | `features/games/lib/dailyGameTally.ts`                  |
| Yearly schedule refresh and low-days warnings for daily games       | `scripts/dailyScheduleScript.ts`                        |
| What 粵拼轉換器 makes of any text                                   | `features/jyutpingConverter/lib/jyutpingConversion.ts`  |
| The parts of a Jyutping syllable                                    | `features/jyutping/lib/syllableParts.ts`                |
| Common Jyutping mistakes and non-Jyutping spelling rules            | `features/jyutping/lib/commonMistakes/`                 |
| Which readings typed in an entry a person must look up              | `features/jyutping/lib/readingCheck.ts`                 |

The rest of 粵拼Ladder is in [its README](../src/features/jyutpingLadder/README.md), and the rest of Jyutdle in [its README](../src/features/jyutdle/README.md).
