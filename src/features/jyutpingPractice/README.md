# 粵拼練習

The page at `/jyutping/practice`, which `/jyutping` redirects to. A reader types the reading of a phrase, in [rounds](../games/README.md) of up to 10 questions. The phrases are the idioms and their readings, taken from [`idioms`](../idioms/README.md); the rules of a round and the mistake bank are in [`games`](../games/README.md).

The rules of a question are in `lib/jyutpingGame.ts`, and how it explains an answer is in `lib/answerExplanations.ts`, which uses the accepted readings and the common mistakes of [`jyutping`](../jyutping/README.md). `JyutpingPractice` plays the rounds with `useRounds`, and draws each board.

## The assist keyboard

The 輔助鍵盤 switch below the board swaps the phone's keyboard for the [assist keyboard](../jyutping/README.md), in rounds and in the warm-up alike. Unlike Jyutdle's, whose shares say 輔助, it is kept for the reader's next visit (`hooks/useAssistSwitch.ts`). It types at the end of the current field, with `typePiece` and `deleteLetters` in `lib/jyutpingGame.ts`, so a tone moves on to the next field as typing does, and ⌫ in an empty field goes back to the one before.

It builds only what 粵拼對照表 can, so not the colloquial finals `eu`, `em`, `ep`, `oet` and `et`. No idiom's reading has one yet. A reader would turn the switch off to type one.

## The warm-up

A warm-up (熱身) is a round of 10 surnames of Hong Kong, whose questions `lib/warmUp.ts` picks and teaches with a lesson each. `WarmUpBoard` plays it with the rules and board of a round, but outside `useRounds`, so it changes neither the best score nor the mistake bank. `WarmUpOffer` asks a reader on their first visit whether to play it.

`pnpm test:contents` checks that each surname of a lesson has only the reading that the lesson teaches, and a recording.
