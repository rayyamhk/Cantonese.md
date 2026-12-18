# Idioms (歇後語)

The idioms, from their Markdown files to the list page, the page of each idiom and 估一估 (the guessing game). Search, 粵拼練習 and the home page take their idioms from here.

To write an idiom, see [CONTRIBUTING.md](../../../CONTRIBUTING.md#adding-new-content). For how 估一估 plays its rounds, see [What the games share](../games/README.md).

## Where idioms come from

```text
src/contents/idioms/*.md + the Git history
  → idiomEntries          reads and checks them, in Node.js only
      → getStaticProps    the HTML of each page
      → pnpm gen:api      public/api/idioms.json, without the articles
          → the browser   the list, suggestions, search and both games with rounds
```

| Where you need idioms             | Use                                                |
| :-------------------------------- | :------------------------------------------------- |
| A page's `getStaticProps`         | `listValidIdioms()`, or `idiomEntries.get()` for 1 |
| A script or a contents test       | `idiomEntries`                                     |
| A component that shows them       | `useIdiomSummaries()`                              |
| A component, once the reader asks | `useLoadIdiomSummaries()`                          |

The HTML of the list page holds the first page of cards, newest first; any other page or order waits for the JSON. Below the cards, 全部歇後語 links to every idiom, grouped by the first letter of its term's Jyutping, so that a crawler sees the whole list without JavaScript.

## What an idiom is known by

- **The file name** is the same as the `term`, and is the idiom's address. Renaming a file breaks links to the old address, and drops the idiom from readers' mistake banks.
- **The `id`** never changes, even when the term does.
- **Its dates and contributors come from Git**, not the frontmatter, and follow a file through renames. An idiom that isn't committed yet counts as added now, by no one.

## An idiom with problems

| Where                        | What happens                                   |
| :--------------------------- | :--------------------------------------------- |
| `pnpm gen:api`, `pnpm build` | Fails, and lists every problem                 |
| `pnpm dev`                   | Reports the problems, and leaves the idiom out |
| Its own page, in `pnpm dev`  | Shows the problem                              |

## Changing it

- **To add a field to the frontmatter**, add it to `idiomSchema.ts` and `idiomTemplate.ts`, then to every idiom. It also goes into the JSON, which the browser downloads whole, so keep it short.
- **An article is plain Markdown.** Tables, strikethrough and HTML don't work, as `MarkdownRenderer` has no plugins for them. It also leaves out the `#` heading, since the page has its own.
- **Changing `PAGE_SIZE`** changes which idioms a shared `?page=` link shows. Keep `SKELETON_COUNT` in `IdiomCardGrid.tsx` the same.
