# 4. Split the jyutping feature by product

Date: 2026-12-16

## Status

Accepted. Supersedes the list of features in [ADR 0002](./0002-organize-by-feature-without-a-content-type-registry.md) where it names `jyutping` and `games`. The rest of ADR 0002 stands.

## Context

ADR 0002 made `jyutping` the feature of the page at `/jyutping`, which "can hold more than its practice game". It came to hold five products: 粵拼練習 with its warm-up, 粵拼轉換器, 粵拼Ladder, Jyutdle, and the shared Jyutping knowledge they build on, with 粵拼對照表 and the assist keyboard. By December 2026 that was 149 files and about 10k lines without tests, 4.3 times the next feature, with one README for half of it.

The products barely touch each other. Jyutdle and 粵拼Ladder import nothing of each other, the converter imports nothing from the feature at all, and no other feature imports it. What 粵拼Ladder and Jyutdle do share, the daily-game module, knows nothing about Jyutping but the type of the syllable dictionary.

## Decision

**One feature per product.**

| Feature             | What it holds                                                                                                                                                                                     |
| :------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `jyutping`          | The shared Jyutping knowledge and UI: syllable parts, the syllable dictionary, accepted readings, common mistakes, the reading check, the chart and 粵拼對照表, the tone row, the assist keyboard |
| `jyutpingPractice`  | 粵拼練習, with its warm-up                                                                                                                                                                        |
| `jyutpingConverter` | 粵拼轉換器                                                                                                                                                                                        |
| `jyutpingLadder`    | 粵拼Ladder, with the modules of its scripts                                                                                                                                                       |
| `jyutdle`           | Jyutdle                                                                                                                                                                                           |
| `games`             | What the games share, as before, now with the daily-game module (`DailyGame`, `NextDay`, `ShareButton`, `DevBar`, `dailyGame`, `dailySchedule`, `useNow`) and `useFirstVisitDialog`               |

**Imports go one way.** The four products import `games` and `jyutping`. `games` imports `jyutping`, only for the type of the syllable dictionary, through `DailyGame`. `jyutping` imports neither `games` nor a product, and a lint rule checks it. The products don't import each other.

The page addresses under `/jyutping/` don't change.

Why:

- **The products share no imports with each other**, so each cut follows a seam that is already there, with no edge to untangle.
- **Each product is the size of a normal feature**, so each gets a README and a folder a reader can take in at once.
- **The daily-game module belongs in `games`.** It has nothing about Jyutping but the dictionary's type, and `games` is already what the games share. `useFirstVisitDialog` serves three games and imports nothing of Jyutping, so it goes there too.
- **Names start with `jyutping`** so the features sort together. Jyutdle keeps its own name, which already sorts beside them.

Not chosen:

- **A sibling `dailyGames` feature for 粵拼Ladder, Jyutdle and the daily-game module.** It leaves 粵拼練習 and the converter in one large feature with the shared knowledge, and makes a feature of two products that share nothing but the module `games` can hold.
- **Sub-folders for each game inside `jyutping`.** Code outside a folder imports its `index.ts`, so each would need a wide barrel that re-exports most of the game and puts modules only the scripts use, such as the picking of ladders, on the browser's import path. ADR 0002 keeps barrels out for that reason.

## Consequences

- No product can reach into another, and a change to one product stays in one folder.
- The shared Jyutping knowledge has a narrow interface: what the products import from `jyutping`.
- A new Jyutping product starts as a feature of its own.
- Moving the files breaks the history of `git blame` that doesn't follow renames, once more.
