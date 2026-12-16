# How the daily 粵拼 games work

This folder holds both daily games: **粵拼Ladder** (`/jyutping/ladder`) and **[Jyutdle](#jyutdle)** (`/jyutping/jyutdle`). They share Hong Kong daily scheduling (`lib/dailySchedule.ts`), the **syllable dictionary** (`public/api/syllables.json`), `NextDay`, `ShareButton`, and yearly schedule tooling (`src/scripts/dailyScheduleScript.ts`). The daily game module (`components/DailyGame.tsx`, with what it keeps in `lib/dailyGame.ts`) runs a game's day, from loading to sharing and the next day, from the game's definition and board; 粵拼Ladder's is `components/JyutpingLadder/ladderGame.ts`, and Jyutdle's `components/Jyutdle/jyutdleGame.ts`.

## 粵拼Ladder

粵拼Ladder (the Jyutping ladder, at `/jyutping/ladder`) gives the reader a start and a target, each a character with its syllable. There is one ladder a day, the same for everyone. The reader climbs from one to the other by typing characters. Each character must read one part away from the syllable above it, where a part is the initial (聲母), the final (韻母) or the tone (聲調).

```text
貓 maau1   start
交 gaau1   聲母 m → g
搞 gaau2   聲調 1 → 2
狗 gau2    韻母 aau → au   target, added by the game
```

The words in bold below are defined in [GLOSSARY.md](../../../GLOSSARY.md). This file says how the game fits together, where its data comes from, how to keep it, and why the game is as it is. The comments in the code say how each part works.

### Where the data comes from

The game needs two files, and both are checked in. No build makes either. [Changing it](#changing-it) says how to update each.

| Data                        | File                              | What it holds                                                                                          |
| :-------------------------- | :-------------------------------- | :----------------------------------------------------------------------------------------------------- |
| The **ladder schedule**     | `public/api/ladder-schedule.json` | Each day mapped to its start and target                                                                |
| The **syllable dictionary** | `public/api/syllables.json`       | Each syllable mapped to its **shown character** (`shown`, or `null`) and its characters (`characters`) |

Each field of `public/api/syllables.json` has one owner:

- A person edits **`shown`**. A character makes a **common syllable** (ladders start, end and route through it); `null` makes a **rare syllable** (the reader may step onto it, but the game never shows it).
- `pnpm update:readings <commit>` keeps `shown` and writes **`characters`** from rime-cantonese's character list (`char.csv`), at the commit that the [README](../../../README.md) names. Only **accepted readings** count: readings marked 預設 or 常用 (changed tones 變調 among them, such as 話 waa2), plus the site's additions in `readingAdditions` (such as 聽 ting1, 拎 ning1) and any `shown` character whose syllable the list doesn't accept, such as 啊 aa4, minus a few spellings left out in `excludedSyllables`.

**The ladder schedule** is written by a script. See [The daily schedule](#the-daily-schedule).

### How a ladder is made

```text
syllable dictionary
  → createLadderMap        links the syllables one part apart
  → pickLadder             picks a start and a target, in pnpm update:ladders
  → ladder-schedule.json   holds them for each day
  → createLadder           works out par, as the page opens
```

1. **The map** links every syllable that some character reads to those one part away from it. Each climb is a walk on this map, and a breadth-first search on it finds every distance and shortest route.
2. **Picking** takes a common syllable at random as the start, and counts the steps to each other one twice: through any syllable, and through common ones only. One is a possible target only where both counts are the steps the day asks for. Otherwise a reader who knew a rare character could take a shortcut and beat par. The script then picks one at random that its rules allow.
3. **On the day**, the page makes the same map, works out the par of the day's start and target, and judges each character typed against the last syllable (`judgeStep`).

### The daily schedule

Each line of the schedule is a day with its start and target:

```json
"2026-12-11": ["貓 maau1", "狗 gau2"],
```

The **par** is not there, as the page works it out. Anyone can open the file and see the ladders to come. That is accepted.

A day begins at 00:00 in Hong Kong, wherever the reader is. Past the last day in the file, a day takes the ladder of the same date in an earlier year. So the game never stops for want of a new year. It only repeats itself.

#### Refreshing the schedule

`pnpm update:ladders` replaces the whole schedule with one year from today. Only today's ladder stays, as readers may be climbing it. Run it:

- **before the days run out.** `pnpm check` prints a warning once fewer than 60 are left, but does not fail.
- **after changing the syllable dictionary or the rules below**, to bring the change into the ladders to come.
- **when a ladder stops working.** See [What can break a scheduled ladder](#what-can-break-a-scheduled-ladder).

Then review the diff, put back any [days edited by hand](#days-edited-by-hand), commit it and **deploy it the same day**. The site shows the old schedule until then. So if it goes out on a later day, that day's ladder changes partway through: readers get different ladders, and one who finished the old ladder starts over. If it cannot go out the same day, run the script again on the day it does.

Besides [how it picks](#how-a-ladder-is-made), the script follows these rules. If it cannot, it stops and writes nothing.

- No pair comes twice, in either direction.
- A character that starts or ends a ladder does not do so again within 30 days.
- The weekday sets the steps: 3 on Monday and Tuesday, 4 from Wednesday to Saturday, 5 on Sunday.

Pairs 5 steps apart are rare: 116 when the schedule began, enough for one year of Sundays. In a year straight after another, some Sundays find none left, 3 to 16 of them when tried. They get a ladder of 4 steps, and the script lists them. Showing more rare syllables helps: the most there could be is 742, with a character for every one.

#### Days edited by hand

A person can give a day another ladder in the JSON. These days were:

- **2027-02-08**: 吉 gat1 → 利 lei6, for Lunar New Year week

**`pnpm update:ladders` loses them**, as it picks every day but today's again, and the diff of a whole year doesn't show which they were. So list each one here, and put it back after a refresh. If there are ever more than a few, let the script keep them instead.

`pnpm test:contents` checks that such a ladder works, but not that it follows the script's rules. So give it the weekday's steps, and characters that the 30 days around it don't use.

#### What can break a scheduled ladder

The schedule is made once, but the page plays it with the syllable dictionary as it is on the day. So a later change to it can break a ladder that was fine when it was picked.

| Change                                                         | Effect on the days already scheduled                                                                                                           |
| :------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------- |
| Giving a rare syllable a `shown` character in `syllables.json` | **Safe.** The steps stay the same. 提示 and 最短路線 may go through the new character.                                                         |
| Showing a common syllable with another character               | **Safe.** A start or target keeps the character in the schedule. Other rungs of a route show the new one.                                      |
| Turning a `shown` character back to `null`                     | **Can break a ladder.** If the target or every shortest route needs that syllable, no answer is as short as possible, or there is none.        |
| `pnpm update:readings`, or a change to `readingAdditions`      | **Can break a ladder.** A new reading can open a shortcut. A reading taken away can leave a start or target that no longer reads its syllable. |

`pnpm test:contents`, which is part of `pnpm check`, tests every day in the file, days gone by too, since a later year can repeat them. It names each broken day and says why:

```text
2027-03-16: no shortest route from wai6 to gaau1 goes through common syllables only
```

A ladder that only changes length within 3 to 5 steps still passes, and the page shows its new difficulty.

**To fix it,** run `pnpm update:ladders` and commit the new schedule together with the change that broke the old one. If today's own ladder is broken, today gets another, and the script says so. If the change was not worth it, undo it instead, and the schedule is fine again.

If a broken ladder does reach the site, the page says 搵唔到字梯，遲啲再試下。 for that day, and the next day's works as usual.

### Why it is so

- **The game adds the target.** One part from it, the last step would ask nothing of the reader, as the target is already on the board. It still counts as a step.
- **懶音 is explained, never accepted.** Where only a 懶音 form would fit, such as lei5 for 你 nei5, the game says so. The forms are the 懶音 of `commonMistakes/`.
- **A close tone is explained too.** Where a character would fit if its tone were one that people mix up with it, such as wan3 for 運 wan6, the game says how to tell the two apart. It looks for 懶音 first.
- **So is a misread syllable,** after those two. Someone on gong1 may type 東 dung1, taking its sound to be written dong1. Only the `misread` rules in `commonMistakes/` count, as no syllable on the ladder shows a spelling that is not 粵拼, such as dz.
- **Going back costs nothing and loses nothing.** Only the steps that reach the target count, and the paths left can be taken up again until the ladder ends.
- **A hint names a part, not a character.** So it gives no step away, and can help from a rare syllable without showing a rare character.
- **The clock runs on with the tab in the background**, as it goes by the wall clock.
- **The page never swaps a ladder by itself.** A reader still climbing at midnight keeps theirs, and gets 展開新一日 once it ends.
- **The shared text hides the characters the reader typed.** Everyone has the same ladder that day, so it shows a square for each step instead, coloured by the part that changed.
- **Every link previews with the same picture.** The site is static files, so a link cannot show a result of its own. The picture shows an example ladder, so it never goes out of date.
- **Only the last finished ladder is kept**, in the reader's browser, besides whether they have seen 玩法. So a reload before the end starts over, and there is no count of ladders done, best score or streak.
- **Nothing kept ever needs migrating.** It counts only on its own day, and the next finished ladder replaces it. One that can't be read, or that no longer fits the day's ladder, counts as none. So when its shape changes, change it and leave old copies to fail.

### Testing it by hand

In `pnpm dev` only, `?date=2028-02-29` opens that day's ladder, and the dev bar under the board shows a shortest route alongside `重玩` (which clears `jyutping-ladder:finished` and restarts the day). At the end, 展開新一日 goes to today's, as the day is not today. To see 玩法 open by itself again, delete `jyutping-ladder:instructions-seen`.

Also in `pnpm dev` only, a line under the board shows a shortest route from the last step to the target, such as 開發模式・最短路線：交 gaau1 → 搞 gaau2 → 狗 gau2. Follow it to finish in par, stray from it to finish in more steps, or step onto a rare syllable to see the route go round it. After two rare steps there may be no common way back, and the line says 由呢度冇常用路線.

### Where each piece lives

Most files are named after what they hold. These are the ones to know first:

- **The rules** are in `lib/syllableParts.ts`, `commonMistakes/`, `ladderMap.ts`, `jyutpingLadder.ts` and `ladderPicking.ts`. They hold only data and rules, and each uses only those before it. The page never picks a ladder, so only the script uses the last.
- **What the game says** of each move and ending, on the page and to screen readers, is in `lib/ladderMessages.ts`.
- **What each move does** to the board, the focus, the announcements and the timer is decided in `lib/ladderClimb.ts`, from the board and an action. `hooks/useLadderClimb.ts` turns what the reader does into actions and carries out those effects; `LadderBoard.tsx` only draws the board.
- **What is wrong with a scheduled day** is worked out in `src/scripts/update-ladders.ts`, and the contents test asks it.

### Changing it

Run `pnpm test:contents` after any of these. If it names a day of the schedule, see [What can break a scheduled ladder](#what-can-break-a-scheduled-ladder).

- **To show a rare syllable**, replace its `null` `shown` value in `public/api/syllables.json` with a character from its `characters` string. More common syllables give more ladders to schedule.
- **To show a different character for a syllable**, change its `shown` value in `public/api/syllables.json`.
- **To show a character for a reading the list doesn't accept**, put it in the syllable's `shown` field in `public/api/syllables.json`, then run `pnpm update:readings` with the commit the README names. Until then `pnpm test:contents` fails. Taking the character out of `shown`, then running the script again, takes the reading away too.
- **To hide a syllable again**, turn its `shown` value back to `null`. This can break scheduled ladders.
- **To get a new year of ladders**, run `pnpm update:ladders`. See [Refreshing the schedule](#refreshing-the-schedule).
- **To update the readings**, run `pnpm update:readings <full commit>`, review the diff of `public/api/syllables.json`, and name the commit in the README. The script keeps each syllable's `shown` character, rewrites `characters`, and prints each reading that came only from `shown`. Check those, as a typo in `shown` becomes a reading. This can break scheduled ladders.
- **To accept a reading the list leaves out**, without showing that character, add it to `readingAdditions`, then rerun the script. The script warns on any addition not marked 罕見 in the list so you can check it for typos.

## Jyutdle

Jyutdle (at `/jyutping/jyutdle`) gives everyone the same single Chinese character each day. The reader has six guesses to spell its full Jyutping syllable — letters plus mandatory tone `1`–`6` in the final slot — on a grid sized to that day's syllable (3–6 slots).

### Where the data comes from

It shares the **syllable dictionary** (`public/api/syllables.json`) with 粵拼Ladder, and has its own **Jyutdle schedule** at `public/api/jyutdle-schedule.json`, mapping each day to `"字 syllable"` (such as `"2026-12-14": "餐 caan1"`).

### Refreshing the schedule

`pnpm update:jyutdles` replaces `public/api/jyutdle-schedule.json` with a new year from today, keeping today's target if it still works. Like `update:ladders`, it uses `src/scripts/dailyScheduleScript.ts`, prefers a balanced weekly mix of lengths 3–6, never repeats a syllable in the schedule, rests each character for 30 days, and warns in `pnpm check` once fewer than 60 days remain. Review the diff, commit it, and **deploy it the same day**; otherwise that day's target changes partway through and readers' saved games for that day reset.

### Why it plays as it does

- **Variable grid with mandatory tone:** The grid matches the exact syllable length (`zou2` has 4 slots, `caan1` has 5), teaching vowel length (`aa` vs `a`), codas and tone numbers together. Tone tiles mark 陰 (1–3) and 陽 (4–6) groups when a guess is in the same group but wrong tone.
- **Real-character validation and Hong Kong spelling nudges:** Every guess must match an **accepted reading**. Rejected spellings draw order- and tone-independent hints from `commonMistakes/`'s `nonJyutping` rules (naming every letter a non-Jyutping spelling could stand for, such as `ch` → `c` or `z`, `y` → `j`, or stopped codas `-p/-t/-k` taking tones `1/3/6`), and tell the reader `粵拼冇「…」呢個音。` for valid-looking combinations with no accepted reading.
- **Two-stage live preview:** Filling the letter slots shows matching tone chips; adding the tone shows a matching character. Previews always prefer each syllable's `shown` character and fall back to its `characters` list only when `shown` is `null` or absent.
- **Daily save only:** Today's in-progress or finished game is kept in `localStorage` under `jyutdle:daily` (with no rounds, best score or mistake bank). If the saved target no longer matches the day's schedule, it starts over.

Every link to the page previews with one picture, `public/assets/jyutdle_banner.png`, which `JyutdlePageSeo.ts` names. Its board solves the 玩法 example, 餐 `caan1`, so it never goes out of date.

### Testing it by hand

In `pnpm dev` only, `?date=2028-02-29` opens that day's puzzle, and the dev bar under the board shows the answer (`開發模式・答案：...`) alongside `重玩` (which clears `jyutdle:daily` and restarts the day). To see the first-visit 玩法 dialog again, delete `jyutdle:instructions-seen`.

### Where the main pieces are

- **Rules & state:** `lib/jyutdle.ts` holds pure evaluation, key entry and dictionary rules; `lib/jyutdleCues.ts`, `lib/jyutdleNudges.ts` and `lib/jyutdleBreakdown.ts` handle previews, nudges, share text and report links.
- **Play & UI:** `lib/jyutdlePlay.ts` decides each move: from the play (guesses, draft, refusal) and an action, the next play and what to announce, where focus goes and whether to save. `hooks/useJyutdlePlay.ts` turns key presses into actions and carries out those effects; `components/Jyutdle/JyutdleBoard.tsx` draws what it returns.
- **Schedule:** `src/scripts/update-jyutdles.ts` picks and validates scheduled days, and `tests/contents/jyutdleSchedule.test.ts` checks them.
