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

```text
eslint/              # The project's own lint rules, such as the order of imports (see the style guide)
public/
├── api/             # Each content type's entry summaries, written at build time to where `dataAddresses` says
src/
├── components/      # UI components
│   ├── content/     # Components for entries that every content type uses (e.g., EntryList, Pagination, Suggestions, LoadFailure when entries fail to load)
│   │   └── <type>/  # Components that only one content type uses (e.g., idioms/IdiomCard)
│   ├── features/    # Features that belong to no content type (search, theme, the Jyutping practice)
│   │   └── games/   # What every game shows the same way (progress bar, streak badge, the end of a round, confetti, best score)
│   └── ui/          # Core UI primitives (mostly from Shadcn)
├── configurations/  # Content type registry, data providers, route handlers, renderers
│   └── schemas/     # Zod validation schemas (base + per content type)
├── contents/        # Primary data storage (Markdown files with frontmatter)
├── hooks/           # React hooks that run the logic in `lib/` on a page (e.g., useEntrySummaries, useList, useRounds)
├── lib/             # Logic with no UI, such as entries, lists, search, addresses, SEO and the theme (see below)
│   └── games/       # The rules of the games: the round they share, each game's own rules, and the best score
├── pages/           # Next.js routes using the Page Router (SSG), with a folder of pages for each content type
├── scripts/         # Developer tooling (e.g., content generator, API generator, local server)
├── styles/          # Global CSS and Tailwind 4 configuration
└── tests/           # Tests, grouped by what they need in order to run
    ├── unit/        # Unit and integration tests, which need only the code
    ├── site/        # Site tests, which check a build against the source
    └── browser/     # Browser tests, which open a build in Chromium
```

## Data & Content Architecture

The project leverages an extensible registry pattern for content management. Primary data is organized into directories at `src/contents/<type>`, where each entry is stored as a markdown (`.md`) file containing strictly typed frontmatter.

### Content types

What each content type is, and what it gives the parts every content type shares. [Adding a Content Type](./content-management.md) walks through each of them.

- **Registry (`src/configurations/registry.ts`)**: The central configuration hub that maps each registered content type to its respective Zod schema, rendering labels, file name rule, and configuration metadata.
- **Schemas (`src/configurations/schemas/`)**: Defines the strict frontmatter shape for each content type. All schemas **must** extend `BaseFrontmatterSchema` to ensure core fields like `id` are consistently present.
- **Route Handlers (`src/configurations/routeHandlers.ts`)**: Provides the `getStaticPaths` and `getStaticProps` that each content type's pages use, given that content type.
- **Renderers (`src/configurations/renderers.tsx`)**: What shared components need from every content type, such as its card in a list, in search and in suggestions. Anything that only one page shows belongs in that page instead.
- **Search Providers (`src/configurations/searchProviders.ts`)**: Lists the parts of an entry that a search looks at, such as its term and answer, each with its Jyutping.
- **SEO Providers (`src/configurations/seoProviders.ts`)**: What each content type gives `pageSeo` for its list and detail pages: the title and description, what each page is about in JSON-LD (such as a term set and its terms), and the dates and authors of an entry.
- **Template Providers (`src/configurations/templateProviders.ts`)**: Defines the default frontmatter skeleton for each content type, used by the `pnpm gen:content` CLI to scaffold new `.md` files with a random `id`.
- **Management**: A developer CLI tool (`pnpm gen:content <type> <term>`) that automates the generation of compliant `.md` files using predefined template providers.

### Entries at build time

Only the build reads the markdown files and the Git history. The browser gets what it needs from the public JSON.

- **Entries (`src/lib/entries.ts`)**: The only place that reads the markdown files. It validates every entry, adds its Git history, and supplies the result to the pages, the sitemap and the public JSON files. Those JSON files are output for the browser; build code never reads them back.
- **Entry history (`src/lib/entryHistory.ts`)**: The only place that reads the Git history. It supplies when each entry was added, when it was last updated and who contributed to it, and keeps all three when a file is renamed or moved. `pnpm gen:api` (and so `pnpm build`) fails when the history is incomplete, for example in a shallow clone, while `pnpm dev` only warns.
- **Validation (`src/lib/entries.ts`, `src/tests/unit/contents.test.ts`)**: The entries module checks that every entry satisfies its schema, has a unique `id`, has a file name that matches its frontmatter, and has an article. `pnpm gen:api` (and so `pnpm build`) and `pnpm test:unit` fail and list every problem. The test suite also checks that each content type is fully registered.

### Lists and search

How a reader finds entries, in the HTML that the build writes and in the browser.

- **Entry summaries (`src/hooks/useEntrySummaries.ts`)**: The only place that loads entry summaries in the browser, from the public JSON. It says whether the summaries of one content type, or of all of them, are loading, failed or ready, and keeps a failure while it tries again. It also loads them on demand, sharing what it already has.
- **Entry selection (`src/lib/entrySelection.ts`)**: The only place that sorts entries, splits them into pages, and picks suggestions. The build uses it to put the first page and the suggestions in the HTML, and the browser uses it for everything that depends on the visitor.
- **List address (`src/lib/listAddress.ts`)**: The only place that reads a list's order and page from its address (`sort` and `page`), and changes them. It leaves out whatever is the default, gives anything the list cannot show the default instead, goes back to the first page for a new order, and keeps the rest of the address. The build puts the entries of the default address in the HTML, and `useList` (`src/hooks/useList.ts`) shows the entries for the address in the browser.
- **Entry search (`src/lib/entrySearch.ts`)**: The only place that decides which entries match a search, and which match best. It runs in the browser on the public JSON.

### Every page

- **Page SEO (`src/lib/pageSeo.ts`)**: The only place that gives a page its SEO: the title, which it ends with the name of the site, the description, the canonical address, the Open Graph type, and the JSON-LD. It describes every page as a WebPage, gives it a breadcrumb from the home page when asked, links it to what the page is about, and on the home page alone describes the site and its publisher. A page gives it only what is its own.
- **Theme (`src/lib/theme.ts`)**: The only place that decides whether the page is light or dark, from the reader's saved choice or else the device's setting. `src/pages/_document.tsx` runs it as an inline script before the page paints, so a page is never shown in the wrong theme first.

### Games

Each game binds its own rules to the round that every game shares, and runs them on the page with the same hook, focus and end of a round.

- **Round (`src/lib/games/round.ts`)**: The rules every round of a game shares: it asks about 10 different items, each equally likely, then moves from asking to answered for each question; an answer cannot change; the score and the streak count right answers; and the round finishes with a score, celebrated from 80% right. A game binds its own rules once with `createRounds`: how an item becomes a question, and what the game keeps while asking and once answered. A round is plain data that each move turns into the next, so the rules are tested without a page.
- **Rounds of a game (`src/hooks/useRounds.ts`)**: Runs a game's rounds on the page. It loads the entries, keeps a failure while it tries again, makes what the round asks about from them, plays each move the game makes on the round the last move left, saves the score as the move that ends the round is played, once, and starts another round. It says when a round should take the focus: every round the reader asked for, but not the first. A game gives it its content type, how to start a round and the key of its best score, and keeps only its layout, the focus and the keys.
- **Focus request (`src/hooks/useFocusRequest.ts`)**: Moves the focus where a move asks for it, once the page shows what the move changed, and again when asked twice for the same place. Both games ask it for the focus with each move, starting from where `useRounds` says a round should take the focus; each game only says where its places are.
- **End of a round (`src/components/features/games/RoundEnd.tsx`)**: What every game shows once a round is over: the score, with confetti for a good one, the game's message, the best score and the button to play another, all read out at once. A game gives it the round, its verb and its message, and says where the score and the rest go on its own board.
- **Best score (`src/lib/games/bestScore.ts`)**: The only place that keeps a game's best score, in the reader's browser and nowhere else. Each game names its own key, so the best scores of two games never mix. It treats blocked storage, or a value that no round can score, as no best score, and tells the game when another tab saves a new one. A game gives `useRounds` only its key: the hook saves the score, keeps it up to date and leaves it out of the page's HTML.
- **Guessing game (`src/lib/games/guessingGame.ts`)**: The rules of 估一估 on the idioms list page, on top of the round: which options each question offers, which choice it takes, how each option turned out, and the message for a score. The game on the page runs it with `useRounds`, shows it, and handles the focus, the keys and what screen readers hear.
- **Jyutping practice (`src/lib/games/jyutpingGame.ts`)**: The rules of 粵拼練習, on top of the round: which phrases it can ask about, how what is typed under each character splits into syllables and when it can be submitted, how each syllable is graded against the reading, and the message for a score. The rules know nothing about where a phrase comes from. The game on the static page `/jyutping` (`src/components/features/jyutpingPractice/`) runs it with `useRounds` from phrases made of idioms, shows it, and handles the focus, the keys and what screen readers hear.
- **Jyutping practice phrases (`src/lib/games/jyutpingPhrases.ts`)**: Turns the terms and answers of idioms into phrases for the Jyutping practice, leaving out those the game cannot ask about and those it would ask twice. Phrases from another content type would come from a module beside it.
- **Jyutping reference (`src/components/features/jyutpingPractice/JyutpingReference.tsx`)**: What 粵拼對照表 under the Jyutping practice teaches, beside the table that shows it: the six tones, and the spellings readers who speak Cantonese often get wrong, each with example characters. A test checks every example against to-jyutping, so a typo can't teach a wrong spelling.

### Routing

Each content type owns its pages: a list page at `src/pages/<type>/index.tsx` and an entry page at `src/pages/<type>/[fileName].tsx`, both built from shared components and the route handlers. Content types share the data layer but not a page template, so one content type can look and behave differently from another (see [ADR 0001](./adr/0001-content-types-own-their-pages.md)).

Every markdown file at `src/contents/<type>/<fileName>.md` is statically generated at the `/<type>/<fileName>` URL path, because the entry page's `getStaticPaths` lists every entry of its content type.

Static pages, such as the home page and the Jyutping practice at `/jyutping`, each have a file in `src/pages/`, which gets its SEO from `pageSeo`, and an address in `staticPageAddresses` (`src/lib/addresses.ts`), which puts them in the sitemap. A test checks that the two lists match.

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
