# Search

Finds idioms by Chinese text or Jyutping. The header in [`appShell`](../appShell/README.md) opens it, and holds the ⌘K / Ctrl+K shortcut. It runs in the browser, on the idiom summaries, which load when the dialog first opens.

## What matches

Only the term and the answer, with their Jyutping. Not the explanation or the article.

- **Text** matches whatever the spaces, punctuation, capitals or full-width letters.
- **Jyutping** starts at the beginning of a syllable, and only the last syllable may be incomplete. Tones and spaces can be left out. So `aa2 zai2`, `aazai` and `aa z` all find 啞仔食黃蓮, but `ai2` and `a zai` don't.
- **Either** can run from the term into the answer, such as 石罅米畀雞啄.

## Which come first

1. The whole term
2. The start of the term
3. The start of the answer, or all of it
4. Inside the term
5. Inside the answer
6. Across the term and the answer

Jyutping that matches only by splitting letters typed together, such as `aazai` for aa2 zai2, comes after everything else. Equal matches go newest first.

## Changing it

- **The rules** are in `entrySearch.ts`. Run `pnpm test:contents` after changing them, as it searches for every idiom on the site.
- **To search another field**, add it to `getSearchParts`, and give it a place in `rankRange`, which ranks everything after the term as the answer.
