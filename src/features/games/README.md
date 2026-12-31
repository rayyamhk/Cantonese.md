# What the games share

估一估 (the guessing game) and 粵拼練習 (the Jyutping practice) both play in **rounds**: up to 10 questions, then a score. This folder holds everything about a round that is not about idioms or Jyutping, so each game keeps only its own questions, rules and layout.

粵拼Ladder and Jyutdle have no rounds. They are **daily games**, and use the small pieces (the focus, the confetti and the announcements) and the [daily game module](#daily-games). See [粵拼Ladder](../jyutpingLadder/README.md) and [Jyutdle](../jyutdle/README.md).

The words in bold are defined in [GLOSSARY.md](../../../GLOSSARY.md). This file says how the pieces fit together. The comments in the code say how each one works.

## How a round runs

```text
items the game loads
  → createRounds    the game's rules, bound to what every round shares
  → useRounds       starts rounds, plays moves on them, keeps what must last
  → the game's board
  → RoundEnd        the score, and a button to play another
```

A round is plain data, and goes through three phases:

```text
asking → answered → asking → … → finished
```

- **`lib/round.ts` holds the rules**: which questions come up, the score, the **streak** and when a round ends. A move takes a round and returns the next one, or the same one if it isn't allowed, such as answering twice.
- **`useRounds` gives a round its life on the page.** It waits for the items, starts rounds, and saves the answers and the score as moves are played.
- **The game draws the board.** It decides what a question looks like, which keys work and where the focus goes.

粵拼練習 also has a **warm-up**, whose questions it picks itself. `WarmUpBoard` plays it with the same rules and board, but outside `useRounds`, so it changes neither the best score nor the mistake bank.

## The mistake bank

The **mistake bank** (錯題庫) holds the questions of a game that the reader got wrong. The switch above the board chooses between rounds of every question and rounds of the bank.

- A wrong answer puts the question in, with a count of 0.
- Each right answer adds 1, and the third in a row takes the question out. A wrong one sets the count back to 0.
- Answers count in both kinds of round.
- A round of the bank is shorter than 10 when the bank is, and never sets the **best score**.

Each game says what the bank knows a question by, its `idOf`. This decides which edits to the content keep a question in the bank:

| Game     | Known by                    | So the question leaves when    |
| :------- | :-------------------------- | :----------------------------- |
| 估一估   | The idiom's file name       | The file is renamed or removed |
| 粵拼練習 | The phrase with its reading | Its text or reading is changed |

## What is kept in the browser

Nothing of a round is sent anywhere. Each game has its own two keys in `localStorage` for its rounds:

| Game     | Best score            | Mistake bank        |
| :------- | :-------------------- | :------------------ |
| 估一估   | `guess-best-score`    | `guess-mistakes`    |
| 粵拼練習 | `jyutping-best-score` | `jyutping-mistakes` |

A bank is an object of counts, such as `{"十二點半鐘 sap6 ji6 dim2 bun3 zung1":2}`. A value that can't be read counts as none, and so does one in a browser that blocks storage. The games still work, but remember nothing.

## Adding a game with rounds

1. **Write the rules** in the game's own `lib/`. Call `createRounds` with how to make a question from an item, and what to keep while it is asked. Then write the game's moves with the `update`, `answer` and `moveOn` it returns.
2. **Call `useRounds`** with the items, the function that starts a round, two new storage keys, and the bank's `idOf` and `itemOf`.
3. **Show `RoundSwitch`** above the board, whatever the status, so that nothing moves once the items load. Its `warmUp` is only for a game that has one.
4. **Draw the board**, with `roundKey` as its `key` so that each round starts afresh. Change the round only through `play`, with a move that gives the next round and what else to do, such as where the focus goes. Put `mistakeNote` after the result of an answer.
5. **End with `RoundEnd`**, giving it the rounds and the game's own message for the score. A warm-up gives it `warmUp` in place of the rounds.

`GuessingGame.tsx` and `JyutpingPractice.tsx` are the two examples.

## Changing it

- **Don't rename a storage key.** Every reader would lose what is kept under it.
- **Lowering `RIGHT_ANSWERS_TO_LEAVE` empties some banks.** A count that is now too high makes the whole bank unreadable, not only that question. Handle the old counts in `keptMistakeBank.ts` first.
- **Changing `ROUND_LENGTH` affects saved best scores.** They are kept without the length of their round. After lowering it, a higher score is dropped. After raising it, an old 10/10 shows as 10 out of the new length.
- **Changing an `idOf`** drops every question in that game's bank.

## Why it is so

- **Three right answers in a row**, as a guess among the four options of 估一估 is right one time in four.
- **Confetti in a round of the bank is for emptying it**, not for the score. The bank is what the reader is working on.
- **Every visit starts with every question**, even when the bank holds some.

## Testing it by hand

To try the last step of leaving the bank, run this in the browser's console, then reload and switch to 錯題庫:

```js
localStorage.setItem('guess-mistakes', '{"FILE":2}');
```

`FILE` is the name of a file in `src/contents/idioms/`, without `.md`. One right answer then empties the bank. To start over, delete the keys [above](#what-is-kept-in-the-browser). 粵拼練習 then offers a warm-up as on a first visit, once `jyutping-practice:warm-up-offered` is deleted too.

## Daily games

A daily game (粵拼Ladder, Jyutdle) is the same for everyone on a day, and plays once a day. `DailyGame` runs it, from the game's definition and board:

- It loads the syllable dictionary and the game's schedule, then opens the day's game, or says there is none.
- It keeps the game in the reader's browser as the game's rules say (`lib/dailyGame.ts`: every move, or only a game that is over), and takes up the saved one if it still fits the day.
- It holds the game under way and plays its moves. The board draws what it is given and sends what the reader did as an action, and the game's `play` says what that leads to: the next board, what to announce and where the focus goes. What is on the board but not kept, such as what the reader has typed, is the game's own.
- Once the game is over it hands the board `ShareButton` and `NextDay`, with a countdown to the next day. In `pnpm dev` only, it also hands it `DevBar`, with a hint and a button to replay.

A game gives `DailyGame` its rules, its moves, what it says and logs of a game, and its `Board`. Its own folder holds those, such as `ladderGame.ts`.

### What a daily game logs

On cantonese.md only, a daily game logs that it was started and how it ended, with nothing about who played ([ADR 0005](../../../docs/adr/0005-log-events-with-a-function-and-a-database.md)). `lib/dailyGameTally.ts` decides when, for every game:

- **It starts** with the first move that changes what would be kept, so typing and a refused answer don't count. A browser logs one start a day.
- **It ends** with the move that makes it over. Opening a finished game logs nothing.

A game describes its own in the `tally` of its definition: `started` and `ended` each take the game as the move left it, and give an event with its fields. Give the game's own `day`, as a reader may play on past midnight. Whether the reader is new is added to a start. Every event and field must be on the list in `src/lib/tally/events.ts`.

To log a start only once a day, `src/lib/tally/` keeps the day of each game's last one in `localStorage`, under `tally:event:ladder-started` and `tally:event:jyutdle-started`.

### The daily schedule

A schedule is a file in `public/api/` that maps each day to the game of that day, written by a script (`src/scripts/dailyScheduleScript.ts`, run by `pnpm update:ladders` and `pnpm update:jyutdles`). `lib/dailySchedule.ts` reads it:

- **A day begins at 00:00 in Hong Kong**, wherever the reader is, with no summer time.
- **Past the last day in the file, a day takes the game of the same date in an earlier year.** So the game never stops for want of a new year. It only repeats itself.
- **The page never swaps a game by itself.** A reader still playing at midnight keeps theirs, and gets 即刻玩 once it ends.
- **In `pnpm dev` only, `?date=2028-02-29` opens that day's game.**
