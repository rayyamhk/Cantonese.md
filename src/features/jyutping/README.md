# How the daily 粵拼 games work

This folder holds the Jyutping code that the products share: [`jyutdle`](../jyutdle/README.md) and [`jyutpingLadder`](../jyutpingLadder/README.md), the two daily games. They share the **syllable dictionary** (`public/api/syllables.json`).

## The syllable dictionary

Each field of `public/api/syllables.json` has one owner:

- A person edits **`shown`**. A character makes a **common syllable** (ladders start, end and route through it); `null` makes a **rare syllable** (the reader may step onto it, but the game never shows it).
- `pnpm update:readings <commit>` keeps `shown` and writes **`characters`** from rime-cantonese's character list (`char.csv`), at the commit that the [README](../../../README.md) names. Only **accepted readings** count: readings marked 預設 or 常用 (changed tones 變調 among them, such as 話 waa2), plus the site's additions in `readingAdditions` (such as 聽 ting1, 拎 ning1) and any `shown` character whose syllable the list doesn't accept, such as 啊 aa4, minus a few spellings left out in `excludedSyllables`.
