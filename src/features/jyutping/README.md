# How 粵拼Ladder works

粵拼Ladder (the Jyutping ladder, at `/jyutping/ladder`) gives the reader a start and a target, each a character with its syllable. There is one ladder a day, the same for everyone. The reader climbs from one to the other by typing characters. Each character must read one part away from the syllable above it, where a part is the initial (聲母), the final (韻母) or the tone (聲調).

```text
貓 maau1   start
交 gaau1   聲母 m → g
搞 gaau2   聲調 1 → 2
狗 gau2    韻母 aau → au   target, added by the game
```

The words in bold below are defined in [GLOSSARY.md](../../../GLOSSARY.md).

## Where the data comes from

The game needs three things, and all are checked in. No build makes any of them.

| Data                      | File                                | What it holds                                                            |
| :------------------------ | :---------------------------------- | :----------------------------------------------------------------------- |
| The **ladder schedule**   | `public/api/ladder-schedule.json`   | Each day mapped to its start and target                                  |
| The **accepted readings** | `public/api/accepted-readings.json` | Each character mapped to the readings the game counts: 26,974 characters |
| The table of syllables    | `lib/ladderSyllables.ts`            | Each syllable mapped to its **shown character**, or `null`               |

**Accepted readings.** They come from rime-cantonese's character list (`char.csv`). Only readings marked 預設 or 常用 count, and not 變調 ones, plus two kinds the site adds:

- the additions in `readingAdditions` (聽 ting1, 拎 ning1)
- each shown character in `ladderSyllables.ts` with its syllable, where the list doesn't accept it, such as 啊 aa4

`lib/acceptedReadings.ts` holds these rules. `pnpm update:readings <commit>` fetches the list at one commit, applies them and writes the JSON. It prints each reading that came only from the table, and what the list says of it. A typo in the table would become a reading, so a person checks what it prints and reviews the diff, then names the commit in the README.

**The table of syllables.** It has a row for every syllable that some accepted reading reaches. A row with a character makes a **common syllable**: ladders start, end and route through it, and the game shows that character for it. A row with `null` makes a **rare syllable**: the reader may step onto it, but the game never shows it. The comments in the table are a guide for whoever edits it. On a rare row they list the characters that read the syllable, and 建議 marks one that could show it.

**The ladder schedule.** `pnpm update:ladders` writes it. See [The daily schedule](#the-daily-schedule).

The browser loads the readings and the whole schedule with `useDataFile`. If either fails, the page shows the same error and 再試. The table is bundled with the page. Once both arrive, `JyutpingLadder` builds the map once, in a `useMemo`, and hands it to `DailyLadder`.

## The map

`createLadderMap(readings, table)` returns two things:

- **`neighbours`**: every syllable that some character reads, mapped to the syllables one part away from it. Syllables one part apart share the other two parts. So each syllable is filed under three keys, one per part, with that part blanked out (`initial:*aau1`, `final:m*1`, `tone:maau*`). The neighbours of a syllable are the others under its three keys. That avoids comparing every pair.
- **`characters`**: the common syllables with their shown characters, in the table's order. A table row counts only if the readings say its character reads that syllable. So a stale row drops out instead of showing a wrong reading.

`splitSyllable` splits a syllable into its parts. It tries the two-letter initials first, so `gw` is not read as `g`. A syllabic `m` or `ng`, as in 唔 m4 and 吳 ng4, is a final with no initial. No initial is the empty string, as in 愛 oi3.

## The daily schedule

Each line of the schedule is a day with its start and target, each a character and its syllable:

```json
"2026-12-11": ["貓 maau1", "狗 gau2"],
```

The syllable is there because some characters stand for two. The **par** is not there: `createLadder` works it out from the two syllables. Anyone can open the file and see the ladders to come. That is accepted.

### The day

A day begins at 00:00 in Hong Kong, by the reader's own clock, wherever they are. `lib/ladderSchedule.ts` holds the date rules. Above the board are the day's number, its date and its difficulty. The number, as in 第 345 題, counts from 1 January, so it starts again each year.

Past the last day in the file, a day takes the ladder of the same date in the latest earlier year that has it: 3 February 2029 takes that of 2028, or of 2027 where the file has no 2028. A 29 February that no earlier year has takes the first ladder in the file, because 28 February or 1 March would show twice in a row. So the game never stops for want of a new year. It only repeats itself.

### Refreshing the schedule

`pnpm update:ladders` replaces the whole schedule with one year from today. Only today's ladder stays, as readers may be climbing it. Run it:

- **before the days run out.** `pnpm check` prints a warning once fewer than 60 are left, but does not fail.
- **after changing the table, the readings or the rules below**, to bring the change into the ladders to come.
- **when a ladder stops working.** See [What can break a scheduled ladder](#what-can-break-a-scheduled-ladder).

Then review the diff, commit it and **deploy it the same day**. The site shows the old schedule until then. So if it goes out on a later day, that day's ladder changes partway through: readers get different ladders, and one who finished the old ladder starts over. If it cannot go out the same day, run the script again on the day it does.

The script follows these rules. If it cannot, it stops and writes nothing.

- No pair comes twice, in either direction.
- A character that starts or ends a ladder does not do so again within 30 days.
- The weekday sets the steps: 3 on Monday and Tuesday, 4 from Wednesday to Saturday, 5 on Sunday. `WEEK` in the script holds this.

The days gone by leave the file, but the first two rules count them as used. So a pair may come back only after a second refresh.

Pairs 5 steps apart are rare. There were 116 when the schedule began, against 112,672 of 4 steps and 460,820 of 3. That is enough for one year of Sundays. In a year straight after another, some Sundays find none left, 3 to 16 of them when tried. They get a ladder of 4 steps, and the script lists them. Showing more rare syllables helps: the most there could be is 760, with a character for every one.

### Picking a ladder

`pickLadder(map, difficulty, random, isAllowed)` picks a start and a target whose par is the difficulty: 3, 4 or 5 steps. Only the script uses it.

```text
for each common syllable, in a random order, as the start
  distances       = steps to every syllable, through any syllable
  commonDistances = steps to every syllable, through common syllables only
  targets = common syllables where both distances equal the difficulty
  pick a random target that is allowed with this start
if no start has one, there is no ladder
```

Both distances must match. A target whose common route is 4 steps, but which a rare syllable brings within 3, is never picked. Otherwise a reader who knew a rare character could finish in fewer steps than par. Both distances come from a breadth-first search (`findDistances`).

### What can break a scheduled ladder

The schedule is made once, but the page plays it with the table and the readings as they are on the day. So a later change to either can break a ladder that was fine when it was picked.

| Change                                                      | Effect on the days already scheduled                                                                                                           |
| :---------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------- |
| Giving a rare syllable a character, in `ladderSyllables.ts` | **Safe.** The steps stay the same. 提示 and 最短路線 may go through the new character.                                                         |
| Showing a common syllable with another character            | **Safe.** A start or target keeps the character in the schedule. Other rungs of a route show the new one.                                      |
| Turning a character back to `null`                          | **Can break a ladder.** If the target or every shortest route needs that syllable, no answer is as short as possible, or there is none.        |
| `pnpm update:readings`, or a change to `readingAdditions`   | **Can break a ladder.** A new reading can open a shortcut. A reading taken away can leave a start or target that no longer reads its syllable. |

`pnpm test:contents`, which is part of `pnpm check`, tests every day in the file against the table and the readings. Days gone by count too, since a later year can repeat them. It names each broken day and says why:

```text
2027-03-16: no shortest route from wai6 to gaau1 goes through common syllables only
```

It fails for a start or target that no longer reads its syllable, for an answer that is not the shortest possible, and for a ladder of fewer than 3 or more than 5 steps. A ladder that only changes length within 3 to 5 steps still passes, and the page shows its new difficulty.

**To fix it,** run `pnpm update:ladders` and commit the new schedule together with the change that broke the old one. If today's own ladder is broken, today gets another, and the script says so. If the change was not worth it, undo it instead, and the schedule is fine again.

If a broken ladder does reach the site, the page says 搵唔到字梯，遲啲再試下。 for that day, and the next day's works as usual.

## Climbing

`Ladder` is plain data, and each move returns a new one: `takeStep`, `undoStep`, `goBackTo`, `followPath`, `showHint`, `giveUp`. Its `state` is `climbing`, then `done` or `givenUp`.

### Judging a typed character

`judgeStep(ladder, readings, typed)` checks a character against the last syllable on the ladder, in this order:

| Result            | When                                                 | What the reader sees                                                                                                    |
| :---------------- | :--------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------- |
| `notOneCharacter` | Not exactly one Chinese character                    | 打一個中文字                                                                                                            |
| `noReadings`      | The character has no accepted readings               | 搵唔到呢個字嘅讀音                                                                                                      |
| `step`            | Exactly one reading is one part away                 | The step is added                                                                                                       |
| `choice`          | Two or more readings are one part away               | The reader picks one                                                                                                    |
| `lazy`            | Only a 懶音 form of a reading would be one part away | Such as 「你讀 nei5，唔係 lei5。好多人將 n 讀成 l。」                                                                   |
| `tooFar`          | No reading is one part away                          | Its readings, and that each differs in more than one part. With the sound of the last syllable, that it changes nothing |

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
- **提示** (`showHint`): names the part to change next on a shortest route to the target. It looks for a route through common syllables first. If the reader is on a rare syllable with no way back to common ones, it uses a route through any syllable. The hint names a part, never a character, so it shows nothing rare. `hintCount` counts the hints. One asked for again before the reader moves says the same, so it counts once. Going back takes none off.
- **睇答案** (`giveUp`): ends the ladder as `givenUp`.

### The paths tried

Going back never throws steps away. The steps left are kept in `paths`, newest first, each from the start, so together they make a tree of what the reader tried. A path that is the beginning of another is not kept, as the longer one holds it.

`getBranches(ladder, length)` gives the paths that leave the current steps at the rung after `length` of them (0 for the start), one for each next step. The board shows them as chips under that rung. A chip shows the next step and, past one, how many steps the path goes on for, as in 交 gaau1・2 步, and leads to the path's end.

The paths last only for the ladder: the next day's starts with none, and once a ladder is over nothing goes back. The result counts only the steps that reached the target.

`findPath` finds the routes. It runs the breadth-first search backwards from the target, then walks from the reader's syllable to whichever neighbour is one step closer.

## The end of a ladder

`getResult(ladder, map)` returns how the ladder ended:

- **`stepCount`** and **`par`**, shown as such as 用咗 4 步（最少 3 步）, or 用咗最少步數 when they match.
- **`isFewest`**: done in par steps, with or without 提示.
- **`route`**: a shortest route through common syllables, which starts with the rung it runs from.
  - Once done, it runs from the start, shown beside the reader's route.
  - Once given up, it runs from where the reader stopped, unless no common route leads back from there. In that case it runs from the start.

## The timer

The time is not part of the rules, so `Ladder` holds none: `useLadderClimb` keeps it. The clock starts when a ladder shows and stops when it ends, done or given up. It runs on the wall clock, so time with the tab in the background counts too. The time is saved only with the finished ladder, to show again that day (see [What is kept](#what-is-kept)).

- While climbing, `LadderClock` shows the time so far, such as 1:23, and moves on each second. It has `role="timer"`, so a screen reader reads it when asked, not each second.
- Once done, the end shows 所需時間：1:23, and the announcement says it in words, such as 所需時間 1 分 23 秒.
- Once given up, no time is shown.

`describeTime` and `sayTime` in `ladderMessages.ts` write the time.

## After the end

`LadderEnd` shows how the ladder ended:

- **Done:** 成功完成, the steps against par, 所需時間 and the hints, as 使用提示：2. The confetti is thrown for every ladder done, in par steps or not. 最短路線 shows only when the reader took more steps than par.
- **Given up:** 答案, the hints, and the route as the answer. No confetti and no time.

Below that are 分享成績, the way to the next ladder and a link that opens a GitHub issue listing every character the ladder showed, for a reader to report a wrong reading. A route the page doesn't show isn't listed.

`NextLadder` counts down to midnight in Hong Kong, such as 下一條題目會喺07:59:59後出現. Once the new day begins, it says 今日嘅Ladder出咗喇！ and shows 展開新一日, which starts the new ladder.

The page never swaps a ladder by itself. A reader still climbing at midnight keeps theirs, and gets 展開新一日 once it ends.

### Sharing the result

分享成績 (`LadderShareButton`) shares the text that `getShareText` in `lib/ladderShare.ts` writes:

```text
粵拼Ladder | Cantonese.md
第 345 題・2026年12月11日
貓 → 狗
🟦🟨🟩
行咗 3 步（最少步數）・⏱️ 1:23・💡 2 次提示
你又要行幾多步？
https://cantonese.md/jyutping/ladder
```

Everyone has the same ladder that day, so the text never shows a character the reader typed. It shows a square for each step instead, coloured by the part that changed: 🟦 聲母, 🟩 韻母, 🟨 聲調. Once given up, 🏳️ 睇咗答案 stands in place of the steps and the time.

On a phone or a tablet the button opens the device's own menu for sharing, which lists the reader's apps. On a computer, or where that menu fails, it copies the text and says 已複製.

The site is static files, so a link cannot show a result of its own. Every link to the page previews with one picture, `public/assets/jyutping_ladder_banner.png`, which `JyutpingLadderPageSeo.ts` names. It shows an example ladder, so it never goes out of date.

### What is kept

`lib/finishedLadder.ts` saves the last ladder finished, done or given up, as `jyutping-ladder:finished` in `localStorage`:

```json
{
  "day": "2026-12-11",
  "steps": ["交 gaau1", "搞 gaau2", "狗 gau2"],
  "time": 83000,
  "hints": 1
}
```

The day is the ladder's own, so finishing yesterday's after midnight leaves today's to play. The steps are climbed again by the rules when the page opens, so whether the ladder was done, its result and its route are worked out, not saved.

Nothing here ever needs migrating. It counts only on its own day, and the next finished ladder replaces it. If it cannot be read, or its steps no longer fit the day's ladder, the day's ladder starts over. So when the shape changes, change it and leave old copies to fail.

- **A reload before the end** starts the day's ladder over: no steps, no paths, no hint, and the clock at 0:00.
- **A reload after the end** shows the same screen: the ladder, how it ended, the hints, the time once done, 分享成績 and the countdown. The confetti is not thrown again, and the paths tried are gone.
- **With storage blocked**, the game works, but a reload always starts over.

The game counts no ladders done, and keeps no best score or streak. Besides the last ladder finished, the page keeps only whether the reader has seen 玩法.

## 玩法

`LadderInstructions` is the 點樣玩 button under the page's heading and the dialog it opens, titled 玩法. The dialog shows only what a first player needs:

- **What counts as a step:** one example for each part, one from 鴉 aa1, which has no initial, and one that changes two parts and isn't allowed. The part that differs is marked in that part's colour. A unit test checks each example against `findChange`, so a wrong one fails.
- **A whole ladder played:** `LadderDemo` plays 貓 maau1 → 膠 gaau1 → 搞 gaau2 → 狗 gau2 on a small board. Each character is typed into the box, 加入 is pressed, and the step joins the ladder with the part it changed marked. After 搞 the game adds 狗, as it does on the board, saying 最後一步自動完成！, and then it plays again. The demo only shows. Screen readers get a sentence that says the same. With reduce motion it shows the finished ladder and doesn't move.

Going back, the timer, hints and the difficulty are left out, because the board shows them.

The dialog opens by itself on the first visit only. Closing it in any way, with 開始玩, ✕ or Escape, saves `jyutping-ladder:instructions-seen` in `localStorage` (`lib/ladderInstructions.ts`). If storage is blocked, the dialog counts as seen, so it never opens on every visit. The build cannot know whether the reader has been before, so the page opens with the dialog closed and opens it once React takes over.

## Testing it by hand

In `pnpm dev` only, `?date=2028-02-29` opens that day's ladder. The built site ignores it. At the end, 展開新一日 goes to today's, as the day is not today. To play a finished day again, delete `jyutping-ladder:finished` from the browser's `localStorage`.

Also in `pnpm dev` only, a line under the board shows a shortest route from the last step to the target, such as 開發模式・最短路線：交 gaau1 → 搞 gaau2 → 狗 gau2. It comes from `getRoute` and updates after each step. Follow it to finish in par, stray from it to finish in more steps, or step onto a rare syllable to see the route go round it. After two rare steps there may be no common way back, and the line says 由呢度冇常用路線.

`LadderBoard` shows `LadderRouteLine` only when `process.env.NODE_ENV` is `development`. Next.js fixes that value when it builds, so the built site leaves the line out, and a browser test checks that it does.

## Where each piece lives

| What                                                               | File                                                                 |
| :----------------------------------------------------------------- | :------------------------------------------------------------------- |
| The parts of a syllable, and which one changed                     | `lib/syllableParts.ts`                                               |
| The syllables one part apart, and the shortest routes between them | `lib/ladderMap.ts`                                                   |
| The rules: judging, 懶音, the moves, hints and results             | `lib/jyutpingLadder.ts`                                              |
| Picking a ladder for the schedule                                  | `lib/ladderPicking.ts`                                               |
| Which readings of a character count                                | `lib/acceptedReadings.ts`                                            |
| The shown character of each syllable                               | `lib/ladderSyllables.ts`                                             |
| Every word the game says, on the page and to screen readers        | `lib/ladderMessages.ts`                                              |
| Which ladder a day has, and when a day begins and ends             | `lib/ladderSchedule.ts`                                              |
| The last ladder finished, kept for its day                         | `lib/finishedLadder.ts`                                              |
| The text that shares a result                                      | `lib/ladderShare.ts`                                                 |
| 分享成績                                                           | `components/JyutpingLadder/LadderShareButton.tsx`                    |
| Loading the data and building the map                              | `components/JyutpingLadder/JyutpingLadder.tsx`                       |
| The day's ladder, under way or finished, and the new day's         | `components/JyutpingLadder/DailyLadder.tsx`                          |
| What each move does: the focus, the announcements, the timer       | `hooks/useLadderClimb.ts`                                            |
| One ladder as the page shows it                                    | `components/JyutpingLadder/LadderBoard.tsx`                          |
| The time so far, while climbing                                    | `components/JyutpingLadder/LadderClock.tsx`                          |
| The countdown, and 展開新一日                                      | `components/JyutpingLadder/NextLadder.tsx`                           |
| A rung, which goes back to it while climbing                       | `components/JyutpingLadder/RungRow.tsx`                              |
| The chips for the paths tried, under a rung                        | `components/JyutpingLadder/LadderBranches.tsx`                       |
| The route line, in development only                                | `components/JyutpingLadder/LadderRouteLine.tsx`                      |
| 玩法: what counts as a step, and the demo                          | `components/JyutpingLadder/LadderInstructions.tsx`, `LadderDemo.tsx` |
| Whether the reader has seen 玩法                                   | `lib/ladderInstructions.ts`                                          |
| Fetching rime-cantonese's list and writing the readings            | `src/scripts/update-readings.ts`                                     |
| Refreshing the schedule, and what is wrong with a day              | `src/scripts/update-ladders.ts`                                      |

`syllableParts.ts`, `ladderMap.ts`, `jyutpingLadder.ts` and `ladderPicking.ts` hold only data and rules, and each uses only those before it. The text a reader sees is in `ladderMessages.ts`, and what they share in `ladderShare.ts`.

## Changing it

Run `pnpm test:contents` after any of these. If it names a day of the schedule, see [What can break a scheduled ladder](#what-can-break-a-scheduled-ladder).

- **To show a rare syllable**, replace its `null` in `ladderSyllables.ts` with a character that reads it. The comment's 建議 is a good first choice. More common syllables give more ladders to schedule.
- **To show a different character for a syllable**, change its row.
- **To show a character for a reading the list doesn't accept**, put it in the syllable's row, then run `pnpm update:readings` with the commit the README names. Until then `pnpm test:contents` fails. Taking the character out of the row, then running the script again, takes the reading away too.
- **To hide a syllable again**, turn its character back to `null`. This can break scheduled ladders.
- **To get a new year of ladders**, run `pnpm update:ladders`.
- **To update the readings**, run `pnpm update:readings <full commit>`, review the diff of the JSON, and name the commit in the README. This can break scheduled ladders.
- **To accept a reading the list marks 罕見**, without showing that character, add it to `readingAdditions` with an example word, then rerun the script.

`tests/contents/jyutpingLadder.test.ts` checks the table against the readings:

- the table lists exactly the syllables the readings reach, in sorted order
- each shown character reads its syllable
- each difficulty can still pick a ladder

`tests/contents/acceptedReadings.test.ts` checks the shape of the readings and the additions. `tests/contents/ladderSchedule.test.ts` checks that every scheduled ladder still works and that no day is missing.
