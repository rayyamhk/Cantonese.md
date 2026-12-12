# How 粵拼Ladder works

粵拼Ladder (the Jyutping ladder, at `/jyutping/ladder`) gives the reader a start and a target, each a character with its syllable. The reader climbs from one to the other by typing characters. Each character must read one part away from the syllable above it, where a part is the initial (聲母), the final (韻母) or the tone (聲調).

```text
貓 maau1   start
交 gaau1   聲母 m → g
搞 gaau2   聲調 1 → 2
狗 gau2    韻母 aau → au   target, added by the game
```

The words in bold below are defined in [GLOSSARY.md](../../../GLOSSARY.md).

## Where the data comes from

The game needs two things, and both are checked in. No build makes either.

| Data                      | File                                | What it holds                                                            |
| :------------------------ | :---------------------------------- | :----------------------------------------------------------------------- |
| The **accepted readings** | `public/api/accepted-readings.json` | Each character mapped to the readings the game counts: 26,974 characters |
| The table of syllables    | `lib/ladderSyllables.ts`            | Each syllable mapped to its **shown character**, or `null`               |

**Accepted readings.** They come from rime-cantonese's character list (`char.csv`). Only readings marked 預設 or 常用 count, and not 變調 ones, plus the additions in `readingAdditions` (聽 ting1, 拎 ning1). `lib/acceptedReadings.ts` holds that rule. `pnpm update:readings <commit>` fetches the list at one commit, applies the rule and writes the JSON. A person runs it and reviews the diff, then names the commit in the README.

**The table of syllables.** It has a row for every syllable that some accepted reading reaches. A row with a character makes a **common syllable**: ladders start, end and route through it, and the game shows that character for it. A row with `null` makes a **rare syllable**: the reader may step onto it, but the game never shows it. The comments in the table are a guide for whoever edits it. On a rare row they list the characters that read the syllable, and 建議 marks one that could show it.

The browser loads the readings with `useAcceptedReadings`. The table is bundled with the page. Once the readings arrive, `JyutpingLadder` builds the map once, in a `useMemo`, and hands it to `LadderBoard`.

## The map

`createLadderMap(readings, table)` returns two things:

- **`neighbours`**: every syllable that some character reads, mapped to the syllables one part away from it. Syllables one part apart share the other two parts. So each syllable is filed under three keys, one per part, with that part blanked out (`initial:*aau1`, `final:m*1`, `tone:maau*`). The neighbours of a syllable are the others under its three keys. That avoids comparing every pair.
- **`characters`**: the common syllables with their shown characters, in the table's order. A table row counts only if the readings say its character reads that syllable. So a stale row drops out instead of showing a wrong reading.

`splitSyllable` splits a syllable into its parts. It tries the two-letter initials first, so `gw` is not read as `g`. A syllabic `m` or `ng`, as in 唔 m4 and 吳 ng4, is a final with no initial. No initial is the empty string, as in 愛 oi3.

## Picking a ladder

`pickLadder(map, difficulty, random, previous)` picks a start and a target whose **par** is the difficulty: 3, 4 or 5 steps.

```text
for each common syllable, in a random order, as the start
  distances       = steps to every syllable, through any syllable
  commonDistances = steps to every syllable, through common syllables only
  targets = common syllables where both distances equal the difficulty
  pick a random target that is not the ladder just played
if every start's only targets repeat the last ladder, play it again
if none at all, there is no ladder (the page says 搵唔到字梯)
```

Both distances must match. A target whose common route is 4 steps, but which a rare syllable brings within 3, is never picked. Otherwise a reader who knew a rare character could finish in fewer steps than par. Both distances come from a breadth-first search (`findDistances`).

`Math.random` is passed in, so the tests can fix it.

## Climbing

`Ladder` is plain data, and each move returns a new one: `takeStep`, `undoStep`, `goBackTo`, `followPath`, `showHint`, `giveUp`. Its `state` is `climbing`, then `done` or `givenUp`.

### Judging a typed character

`judgeStep(ladder, readings, typed)` checks a character against the last syllable on the ladder, in this order:

| Result            | When                                                 | What the reader sees                                      |
| :---------------- | :--------------------------------------------------- | :-------------------------------------------------------- |
| `notOneCharacter` | Not exactly one Chinese character                    | 打一個中文字                                              |
| `noReadings`      | The character has no accepted readings               | 搵唔到呢個字嘅讀音                                        |
| `step`            | Exactly one reading is one part away                 | The step is added                                         |
| `choice`          | Two or more readings are one part away               | The reader picks one                                      |
| `lazy`            | Only a 懶音 form of a reading would be one part away | Such as 「你讀 nei5，唔係 lei5。好多人將 n 讀成 l。」     |
| `tooFar`          | No reading is one part away                          | Its readings, and that each differs in more than one part |

The input is trimmed and NFC-normalised first, so a compatibility ideograph counts as its unified character.

The 懶音 check (`findLazyForms`) follows the changes that To, McLeod and Cheung (2015) found speakers in Hong Kong make:

- n → l
- ng dropped, or ng added before no initial
- gw/kw → g/k before o
- syllabic ng → m
- the endings -ng ↔ -n and -k ↔ -t

The game never accepts a 懶音 form. It only explains why the step failed.

A step the reader types keeps its own character, and so can be on a rare syllable. Only the start, the target and the routes the game shows use shown characters.

### Moves

- **Step** (`takeStep`): adds the step. If the step is one part from the target, the game adds the target too and the ladder is `done`. The target is already on the board, so that last step asks nothing of the reader, but it still counts as a step.
- **撤回** (`undoStep`): goes back one step. It costs nothing.
- **Going back** (`goBackTo`): tapping any rung above the last goes back to it, which costs nothing either. 撤回 is going back one rung.
- **Taking up a path** (`followPath`): goes to the end of a path tried before.
- **提示** (`showHint`): names the part to change next on a shortest route to the target. It looks for a route through common syllables first. If the reader is on a rare syllable with no way back to common ones, it uses a route through any syllable. The hint names a part, never a character, so it shows nothing rare. Using it sets `hasUsedHint`.
- **睇答案** (`giveUp`): ends the ladder as `givenUp`.

### The paths tried

Going back never throws steps away. The steps left are kept in `paths`, newest first, each from the start, so together they make a tree of what the reader tried. A path that is the beginning of another is not kept, as the longer one holds it.

`getBranches(ladder, length)` gives the paths that leave the current steps at the rung after `length` of them (0 for the start), one for each next step. The board shows them as chips under that rung: 另一條 above the last rung, 行過 at it. A chip shows the next step and how many steps the path goes on for, and leads to the path's end.

The paths last only for the ladder: the next ladder starts with none, and once a ladder is over nothing goes back. The result counts only the steps that reached the target.

`findPath` finds the routes. It runs the breadth-first search backwards from the target, then walks from the reader's syllable to whichever neighbour is one step closer.

## The end of a ladder

`getResult(ladder, map)` returns how the ladder ended:

- **`stepCount`** and **`par`**, shown as such as 用咗 4 步（最少 3 步）, or 用咗最少步數 when they match.
- **`isFewest`**: done in par steps, with or without 提示.
- **`route`**: a shortest route through common syllables, which starts with the rung it runs from.
  - Once done, it runs from the start, shown beside the reader's route.
  - Once given up, it runs from where the reader stopped, unless no common route leads back from there. In that case it runs from the start.

## The timer

The time is not part of the rules, so `Ladder` holds none: `LadderBoard` keeps it. The clock starts when a ladder shows and stops when it ends, done or given up. It runs on the wall clock, so time with the tab in the background counts too. Nothing is kept: the time is shown, never saved.

- While climbing, `LadderClock` shows the time so far, such as 1:23, and moves on each second. It has `role="timer"`, so a screen reader reads it when asked, not each second.
- Once done, the end shows 所需時間：1:23, and the announcement says it in words, such as 所需時間 1 分 23 秒.
- Once given up, no time is shown.

`describeTime` and `sayTime` in `ladderMessages.ts` write the time.

## After the end

`LadderEnd` shows how the ladder ended:

- **Done:** 成功完成, the steps against par, and 所需時間. The confetti is thrown for every ladder done, in par steps or not. 最短路線 shows only when the reader took more steps than par.
- **Given up:** 答案, and the route as the answer. No confetti and no time.

Below that are 下一條 and a link that opens a GitHub issue listing every character the ladder showed, for a reader to report a wrong reading. A route the page doesn't show isn't listed.

The game counts no ladders done and keeps no best score. The chosen difficulty applies from the next ladder. `LadderBoard` keeps it in its state, and it does not go in `localStorage`, so a new visit starts again at 3 steps. The only thing the ladder page keeps is whether the reader has seen 玩法.

## 玩法

`LadderInstructions` is the 點樣玩 button under the page's heading and the dialog it opens, titled 玩法. The dialog shows only what a first player needs:

- **What counts as a step:** one example for each part, one from 鴉 aa1, which has no initial, and one that changes two parts and isn't allowed. The part that differs is marked in that part's colour. A unit test checks each example against `findChange`, so a wrong one fails.
- **A whole ladder played:** `LadderDemo` plays 貓 maau1 → 膠 gaau1 → 搞 gaau2 → 狗 gau2 on a small board. Each character is typed into the box, 加入 is pressed, and the step joins the ladder with the part it changed marked. After 搞 the game adds 狗, as it does on the board, saying 最後一步自動完成！, and then it plays again. The demo only shows. Screen readers get a sentence that says the same. With reduce motion it shows the finished ladder and doesn't move.

Going back, the timer, hints and the difficulty are left out, because the board shows them.

The dialog opens by itself on the first visit only. Closing it in any way, with 開始玩, ✕ or Escape, saves `jyutping-ladder:instructions-seen` in `localStorage` (`lib/ladderInstructions.ts`). If storage is blocked, the dialog counts as seen, so it never opens on every visit. The build cannot know whether the reader has been before, so the page opens with the dialog closed and opens it once React takes over.

## Testing it by hand

In `pnpm dev` only, a line under the board shows a shortest route from the last step to the target, such as 開發模式・最短路線：交 gaau1 → 搞 gaau2 → 狗 gau2. It comes from `getRoute` and updates after each step. Follow it to finish in par, stray from it to finish in more steps, or step onto a rare syllable to see the route go round it. After two rare steps there may be no common way back, and the line says 由呢度冇常用路線.

`LadderBoard` shows `LadderRouteLine` only when `process.env.NODE_ENV` is `development`. Next.js fixes that value when it builds, so the built site leaves the line out, and a browser test checks that it does.

## Where each piece lives

| What                                                                     | File                                                                 |
| :----------------------------------------------------------------------- | :------------------------------------------------------------------- |
| The rules: parts, the map, judging, moves, hints, results, picking       | `lib/jyutpingLadder.ts`                                              |
| Which readings of a character count                                      | `lib/acceptedReadings.ts`                                            |
| The shown character of each syllable                                     | `lib/ladderSyllables.ts`                                             |
| Every word the game says, on the page and to screen readers              | `lib/ladderMessages.ts`                                              |
| Loading the readings and building the map                                | `components/JyutpingLadder/JyutpingLadder.tsx`                       |
| One ladder at a time: the moves, the focus, the announcements, the timer | `components/JyutpingLadder/LadderBoard.tsx`                          |
| The time so far, while climbing                                          | `components/JyutpingLadder/LadderClock.tsx`                          |
| A rung, which goes back to it while climbing                             | `components/JyutpingLadder/RungRow.tsx`                              |
| The chips for the paths tried, under a rung                              | `components/JyutpingLadder/LadderBranches.tsx`                       |
| The route line, in development only                                      | `components/JyutpingLadder/LadderRouteLine.tsx`                      |
| 玩法: what counts as a step, and the demo                                | `components/JyutpingLadder/LadderInstructions.tsx`, `LadderDemo.tsx` |
| Whether the reader has seen 玩法                                         | `lib/ladderInstructions.ts`                                          |
| Fetching rime-cantonese's list and writing the readings                  | `src/scripts/update-readings.ts`                                     |

`jyutpingLadder.ts` holds only data and rules. All text a reader sees is in `ladderMessages.ts`.

## Changing it

- **To show a rare syllable**, replace its `null` in `ladderSyllables.ts` with a character that reads it. The comment's 建議 is a good first choice. More common syllables give more ladders, and can lower the par of some pairs.
- **To show a different character for a syllable**, change its row.
- **To update the readings**, run `pnpm update:readings <full commit>`, review the diff of the JSON, and name the commit in the README.
- **To accept a reading the list marks 罕見**, add it to `readingAdditions` with an example word, then rerun the script.

`tests/contents/jyutpingLadder.test.ts` checks the table against the readings:

- the table lists exactly the syllables the readings reach, in sorted order
- each shown character reads its syllable
- each difficulty can still pick a ladder

`tests/contents/acceptedReadings.test.ts` checks the shape of the readings and the additions. Run `pnpm test:contents` after either change.
