# Unihan: the school grades of characters

`kGradeLevel.txt` holds the `kGradeLevel` field of the [Unicode Han Database (Unihan)](https://www.unicode.org/reports/tr38/#kGradeLevel), from `Unihan_DictionaryLikeData.txt` of [Unicode 18.0.0](https://www.unicode.org/Public/18.0.0/ucd/), dated 2026-07-31. It keeps the file's header and only the lines of that field, unchanged. The field gives the year of primary school in Hong Kong by which a pupil is expected to know a character, from 1 to 6. Unihan says it is derived from 朗文初級中文詞典 (Hong Kong: Longman, 2001).

It is © Unicode, Inc., under the [Unicode License v3](./LICENSE). It is not part of the site's CC0 data.

`pnpm gen:api` builds `public/api/common-characters.json` from it: the characters of each year, which 粵拼字梯 shows a syllable with when the site's own text has no character for it.

To update it, take the same lines from a newer Unicode version, change the version above, and run `pnpm check`, as a commit of its own.
