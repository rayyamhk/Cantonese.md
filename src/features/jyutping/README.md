# Jyutping

This folder holds the Jyutping knowledge and UI that the Jyutping products share, so that each product keeps only its own rules and page. It imports no other feature ([ADR 0004](../../../docs/adr/0004-split-jyutping-by-product.md)), and its place in the family is one-way: the products import it.

| Product                                      | What it takes from here                                                                           |
| :------------------------------------------- | :------------------------------------------------------------------------------------------------ |
| [粵拼練習](../jyutpingPractice/README.md)    | The same as 粵拼Ladder, and the assist keyboard and the tone row                                  |
| [粵拼Ladder](../jyutpingLadder/README.md)    | The syllable parts, the dictionary, the accepted readings and the common mistakes, and 粵拼對照表 |
| [Jyutdle](../jyutdle/README.md)              | The same, and the chart, the assist keyboard and the tone row                                     |
| [粵拼轉換器](../jyutpingConverter/README.md) | Nothing                                                                                           |

The words in bold are defined in [GLOSSARY.md](../../../GLOSSARY.md). The comments in the code say how each part works.

## What it holds

- **The syllable parts** (`lib/syllableParts.ts`): what a syllable is made of, its initial, its final and its tone, and which one differs between two syllables. It is the one inventory of the parts. The chart, the assist keyboard, the common mistakes and the products read their parts from it.
- **The syllable dictionary** (`lib/syllables.ts`): the types of `public/api/syllables.json`, [below](#the-syllable-dictionary), and what answers questions about a loaded one, such as the accepted readings of a character or the shown character of a syllable.
- **The accepted readings** (`lib/acceptedReadings.ts`): which readings of a character count, and the site's additions to them.
- **The common mistakes** (`lib/commonMistakes/`): the ways people often get a syllable wrong, and why. It knows only the 粵拼 scheme, no character, data or game.
- **The reading check** (`lib/readingCheck.ts`): finds the readings typed in an entry that no source gives, for a person to look up. `pnpm test:contents` runs it on the idioms.
- **The chart and 粵拼對照表** (`lib/jyutpingChart.ts`, `components/JyutpingReference.tsx`): the table of every initial, the everyday finals and the six tones, each with an example character.
- **The tone row and the assist keyboard** (`components/JyutpingToneRow.tsx`, `components/AssistKeyboard.tsx`, `lib/assistKeyboard.ts`): an on-screen keyboard that builds a syllable in three steps. It asks its host which pieces are ruled out and how each tone is marked, so it knows nothing of any game. A host shows it with the 輔助鍵盤 switch (`components/AssistKeyboardSwitch.tsx`), which is one setting for every host, kept for the reader's next visit (`hooks/useAssistSwitch.ts`).

## The syllable dictionary

Each field of `public/api/syllables.json` has one owner:

- A person edits **`shown`**. A character makes a **common syllable** (ladders start, end and route through it); `null` makes a **rare syllable** (the reader may step onto it, but the game never shows it).
- `pnpm update:readings <commit>` keeps `shown` and writes **`characters`** from rime-cantonese's character list (`char.csv`), at the commit that the [README](../../../README.md) names. Only **accepted readings** count: readings marked 預設 or 常用 (changed tones 變調 among them, such as 話 waa2), plus the site's additions in `readingAdditions` (such as 聽 ting1, 拎 ning1) and any `shown` character whose syllable the list doesn't accept, such as 啊 aa4, minus a few spellings left out in `excludedSyllables`.
