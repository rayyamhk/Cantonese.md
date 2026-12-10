# Technical Architecture

> Single source of truth for the project's technology stack, folder structure, and data architecture.

## Core Technologies

- **Runtime**: Node 26
- **Package Manager**: pnpm 12
- **UI Framework**: Next.js 16 (Page Router SSG), React 19, TypeScript 6, Tailwind CSS 4, Shadcn UI (using **Base UI** primitives and **Tabler** icons)
- **Validation**: Zod for both runtime and build-time content validation
- **Data Fetching**: TanStack Query 5 for data fetching and state management
- **Testing**: Vitest for unit and integration testing, and for testing the built site. Playwright for opening the built site in a browser

### Key Dependency Decisions

1. **Next.js Page Router**: Intentionally using Page Router SSG because the entire website is designed to be static.
2. **Shadcn with Base UI**: We use **Base UI** instead of Radix for its superior flexibility and active maintenance. If you need new components, please refer to [Shadcn UI](https://ui.shadcn.com/).

## Folder Structure

The code is organized by feature, and each test sits beside the code it tests (see [ADR 0002](./adr/0002-organize-by-feature-without-a-content-type-registry.md)).

```text
eslint/                  # The project's own lint rules, such as the order of imports, each with its test
public/
├── api/                 # The idiom summaries, written at build time to where `dataAddresses` says
src/
├── components/          # Components that no one feature owns, such as Section and LoadFailure. They import no feature
│   └── ui/              # The Shadcn primitives
├── contents/idioms/     # Primary data storage (Markdown files with frontmatter)
├── features/            # One folder for each feature, split by kind
│   ├── appShell/        # What frames every page: the layout, header, footer, logo and SEO tags
│   ├── idioms/          # Entries and their history, schema, cards, list and entry pages, SEO, the guessing game
│   ├── jyutping/        # The page at /jyutping: the Jyutping practice and the reference table
│   ├── games/           # What every game shares: rounds, best scores, focus, the end of a round, confetti. It imports no feature
│   ├── search/          # The search bar and modal, and which entries match
│   ├── theme/           # The light and dark theme
│   └── home/            # The home page
├── lib/                 # Logic that no one feature owns: addresses, page SEO, the Jyutping format, sampling, utils
├── pages/               # Next.js routes (Page Router, SSG): each re-exports a page and its getStaticProps
├── scripts/             # Developer tooling (e.g., content generator, API generator, local server)
├── styles/              # Global CSS and Tailwind 4 configuration
└── testing/             # The setup, helpers and mocks of the unit tests
tests/
├── contents/            # Content tests, which check the entries in src/contents
├── site/                # Site tests, which check a build against the source
└── browser/             # Browser tests, which open a build in Chromium
```

Inside a feature, code is split by kind, each folder only where the feature has some:

```text
src/features/<feature>/
├── pages/               # Each page component, with its <Page>Seo.ts and <Page>StaticProps.ts
├── components/          # React components
├── hooks/               # React hooks
└── lib/                 # Logic with no UI
```

A page `XPage.tsx` gets its SEO from `XPageSeo.ts`, and its `getStaticProps` and `getStaticPaths`, which `src/pages` re-exports, from `XPageStaticProps.ts`. Each test sits beside the code it tests. A component or hook that is the only user of some files gets a folder of its own with them, named after it, and an `index.ts` that re-exports it alone: `src/features/appShell/components/Layout/` holds `Layout.tsx`, the `Header`, `Footer`, `Logo` and `SEO` that only it uses, and `index.ts`, so the rest of the code imports `@/features/appShell/components/Layout`. There are no other barrel files: import every other module by its own path. A file that only one feature uses goes in that feature, and one that several use goes in `src/components/` or `src/lib/`, which import no feature.

## Data & Content Architecture

Idioms are the only content type. Their entries are Markdown files at `src/contents/idioms/`, each with strictly typed frontmatter. There is no registry of content types, and no code that is generic over them: the idioms feature holds everything about idioms, and the reading, selection and search of entries know they are idioms (see [ADR 0002](./adr/0002-organize-by-feature-without-a-content-type-registry.md)). A test fails when another folder appears in `src/contents/`, so a second content type starts with a decision of its own.

### Idioms

- **Schema (`src/features/idioms/lib/idiomSchema.ts`)**: The frontmatter of an idiom, whose Jyutping follows the format in `src/lib/jyutpingFormat.ts`, and the types of an idiom (`Idiom`, its summary) and of an idiom with its article (`IdiomEntry`).
- **Entries (`src/features/idioms/lib/idiomEntries.ts`)**: Reads the idioms in `src/contents/idioms/` with `createIdiomEntries`. `listValidIdioms` (`src/features/idioms/lib/validIdioms.ts`) leaves out an idiom with problems, for every page but its own.
- **Pages (`src/features/idioms/pages/`)**: The list page with the guessing game (`IdiomListPage`), and the page of one idiom (`IdiomPage`), each with its static props, which `src/pages/idioms/` re-exports.
- **SEO (`src/features/idioms/pages/IdiomListPageSeo.ts`, `IdiomPageSeo.ts`)**: What the idiom pages give `pageSeo`: their titles and descriptions, what each page is about in JSON-LD (a term set, declared by the list page, and its terms), and the dates and authors of an idiom.
- **Template (`src/features/idioms/lib/idiomTemplate.ts`)**: The frontmatter that `pnpm gen:content <term>` writes into a new idiom, and `toTemplate`, which turns it into the text of the file with a random `id`.

### Entries at build time

Only the build reads the markdown files and the Git history. The browser gets what it needs from the public JSON.

- **Entries (`src/features/idioms/lib/entries.ts`)**: The only place that reads markdown files. `createIdiomEntries` validates every idiom in its folder, adds its Git history, and supplies the result to the pages, the sitemap and the public JSON files. Those JSON files are output for the browser; build code never reads them back.
- **Entry history (`src/features/idioms/lib/entryHistory.ts`)**: The only place that reads the Git history. It supplies when each entry was added, when it was last updated and who contributed to it, and keeps all three when a file is renamed or moved. `pnpm gen:api` (and so `pnpm build`) fails when the history is incomplete, for example in a shallow clone, while `pnpm dev` only warns.
- **Validation (`src/features/idioms/lib/entries.ts`, `tests/contents/`)**: The entries module checks that every entry satisfies its schema, has a unique `id`, has a file name that matches its frontmatter, and has an article. `pnpm gen:api` (and so `pnpm build`) and `pnpm test:contents` fail and list every problem. The content tests also check that search finds every idiom and that the Jyutping practice can ask about each one.

### Lists and search

How a reader finds entries, in the HTML that the build writes and in the browser.

- **Idiom summaries (`src/features/idioms/hooks/useIdiomSummaries.ts`)**: The only place that loads the idiom summaries in the browser, from the public JSON. It says whether they are loading, failed or ready, and keeps a failure while it tries again. It also loads them on demand, sharing what it already has.
- **Entry selection (`src/features/idioms/lib/entrySelection.ts`)**: The only place that sorts entries, splits them into pages, and picks suggestions. The build uses it to put the first page and the suggestions in the HTML, and the browser uses it for everything that depends on the visitor.
- **List address (`src/features/idioms/lib/listAddress.ts`)**: The only place that reads a list's order and page from its address (`sort` and `page`), and changes them. It leaves out whatever is the default, gives anything the list cannot show the default instead, goes back to the first page for a new order, and keeps the rest of the address. The build puts the entries of the default address in the HTML, and `useIdiomList` (`src/features/idioms/hooks/useIdiomList.ts`) shows the entries for the address in the browser.
- **Entry search (`src/features/search/hooks/useSearch/entrySearch.ts`)**: The only place that decides which entries match a search, and which match best. It runs in the browser on the public JSON, and looks at the term and answer of each idiom, each with its Jyutping.

### Every page

- **Page SEO (`src/lib/pageSeo.ts`)**: The only place that gives a page its SEO: the title, which it ends with the name of the site, the description, the canonical address, the Open Graph type, and the JSON-LD. It describes every page as a WebPage, gives it a breadcrumb from the home page when asked, links it to what the page is about, and on the home page alone describes the site and its publisher. A page gives it only what is its own.
- **Theme (`src/features/theme/lib/theme.ts`)**: The only place that decides whether the page is light or dark, from the reader's saved choice or else the device's setting. `src/pages/_document.tsx` runs it as an inline script before the page paints, so a page is never shown in the wrong theme first.

### Games

Each game binds its own rules to the round that every game shares, and runs them on the page with the same hook, focus and end of a round.

- **Round (`src/features/games/lib/round.ts`)**: The rules every round of a game shares: it asks about 10 different items, each equally likely, then moves from asking to answered for each question; an answer cannot change; the score and the streak count right answers; and the round finishes with a score, celebrated from 80% right. A game binds its own rules once with `createRounds`: how an item becomes a question, and what the game keeps while asking and once answered. A round is plain data that each move turns into the next, so the rules are tested without a page.
- **Rounds of a game (`src/features/games/hooks/useRounds/useRounds.ts`)**: Runs a game's rounds on the page. It starts a round from the items the game loads, or reports that loading them failed and lets the reader try again, plays each move the game makes on the round the last move left, saves the score as the move that ends the round is played, once, and starts another round. It says when a round should take the focus: every round the reader asked for, but not the first. A game gives it its items, or why they failed to load, how to start a round and the key of its best score, and keeps only its layout, the focus and the keys. It knows nothing about idioms: each game loads them with `useIdiomSummaries` and makes its items from them, so `games` imports no other feature.
- **Focus request (`src/features/games/hooks/useFocusRequest.ts`)**: Moves the focus where a move asks for it, once the page shows what the move changed, and again when asked twice for the same place. Both games ask it for the focus with each move, starting from where `useRounds` says a round should take the focus; each game only says where its places are.
- **End of a round (`src/features/games/components/RoundEnd/RoundEnd.tsx`)**: What every game shows once a round is over: the score, with confetti for a good one, the game's message, the best score and the button to play another, all read out at once. A game gives it the round, its verb and its message, and says where the score and the rest go on its own board.
- **Best score (`src/features/games/hooks/useRounds/bestScore.ts`)**: The only place that keeps a game's best score, in the reader's browser and nowhere else. Each game names its own key, so the best scores of two games never mix. It treats blocked storage, or a value that no round can score, as no best score, and tells the game when another tab saves a new one. A game gives `useRounds` only its key: the hook saves the score, keeps it up to date and leaves it out of the page's HTML.
- **Guessing game (`src/features/idioms/lib/guessingGame.ts`)**: The rules of 估一估 on the idioms list page, on top of the round: which options each question offers, which choice it takes, how each option turned out, and the message for a score. The game on the page (`src/features/idioms/components/GuessingGame.tsx`) runs it with `useRounds`, shows it, and handles the focus, the keys and what screen readers hear.
- **Jyutping practice (`src/features/jyutping/lib/jyutpingGame.ts`)**: The rules of 粵拼練習, on top of the round: which phrases it can ask about, how what is typed under each character splits into syllables and when it can be submitted, how each syllable is graded against the reading, and the message for a score. The rules know nothing about where a phrase comes from. The game on the static page `/jyutping` (`src/features/jyutping/components/JyutpingPractice/JyutpingPractice.tsx`) runs it with `useRounds` from phrases made of idioms, shows it, and handles the focus, the keys and what screen readers hear.
- **Jyutping practice phrases (`src/features/jyutping/lib/jyutpingPhrases.ts`)**: Turns the terms and answers of idioms into phrases for the Jyutping practice, leaving out those the game cannot ask about and those it would ask twice.
- **Jyutping reference (`src/features/jyutping/components/JyutpingReference.tsx`)**: What 粵拼對照表 under the Jyutping practice teaches, beside the table that shows it: the six tones, and the spellings readers who speak Cantonese often get wrong, each with example characters. A test checks every example against to-jyutping, so a typo can't teach a wrong spelling.

### Routing

A file in `src/pages/` only re-exports a page component, and its `getStaticProps` and `getStaticPaths`, from its feature, so the code and tests of a page live with the feature. `_app`, `_document` and the pages that are only copy, `about-us` and `contribute`, keep their content.

The idioms have a list page at `/idioms` and an entry page at `/idioms/<fileName>`. Every markdown file at `src/contents/idioms/<fileName>.md` is statically generated at its address, because the entry page's `getStaticPaths` lists every idiom.

Static pages, such as the home page and the Jyutping practice at `/jyutping`, each have a file in `src/pages/`, whose page component gets its SEO from `pageSeo` in its own `<Page>Seo.ts`, and an address in `staticPageAddresses` (`src/lib/addresses.ts`), which puts them in the sitemap. A test checks that the two lists match.

### Content Entry Format

Every entry in `src/contents/` is a Markdown file. A typical entry looks like this:

```markdown
---
id: iRNL7TmVZbOW
term: 阿茂整餅
termJyutping: aa3 mau6 zing2 beng2
answer: 冇嗰樣整嗰樣
answerJyutping: mou5 go2 joeng6 zing2 go2 joeng6
explanation: 用嚟形容人「多此一舉」、「冇嘢揾嘢嚟搞」，結果只係自製麻煩、加重負擔。
---

# 阿茂整餅──冇嗰樣整嗰樣

## 字面意思

相傳以前廣州有位出色嘅做餅師傅叫「阿茂」...
```
