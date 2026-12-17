# How the daily 粵拼 games work

This folder holds the Jyutping code that the products share, and **[Jyutdle](#jyutdle)** (`/jyutping/jyutdle`), a daily game. The other daily game, 粵拼Ladder, is [`jyutpingLadder`](../jyutpingLadder/README.md). Both share the **syllable dictionary** (`public/api/syllables.json`) and the [daily game module of `games`](../games/README.md#daily-games), which runs a game's day, from loading to sharing and the next day, from the game's definition and board, and reads its schedule, with yearly schedule tooling in `src/scripts/dailyScheduleScript.ts`; Jyutdle's definition is `components/Jyutdle/jyutdleGame.ts`.

## The syllable dictionary

Each field of `public/api/syllables.json` has one owner:

- A person edits **`shown`**. A character makes a **common syllable** (ladders start, end and route through it); `null` makes a **rare syllable** (the reader may step onto it, but the game never shows it).
- `pnpm update:readings <commit>` keeps `shown` and writes **`characters`** from rime-cantonese's character list (`char.csv`), at the commit that the [README](../../../README.md) names. Only **accepted readings** count: readings marked 預設 or 常用 (changed tones 變調 among them, such as 話 waa2), plus the site's additions in `readingAdditions` (such as 聽 ting1, 拎 ning1) and any `shown` character whose syllable the list doesn't accept, such as 啊 aa4, minus a few spellings left out in `excludedSyllables`.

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
