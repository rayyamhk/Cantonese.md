# rime-cantonese: the character list

`char.csv` is the list of characters and their readings from [CanCLID/rime-cantonese-upstream](https://github.com/CanCLID/rime-cantonese-upstream), copied unchanged from commit [`4cb67a4`](https://github.com/CanCLID/rime-cantonese-upstream/blob/4cb67a486312e5f0f13cc842433617104d75de87/char.csv) of 2026-08-10. It is the work of the Cantonese Computational Linguistics Infrastructure Development Workgroup (CanCLID), released under the [Creative Commons Attribution 4.0 International License](./LICENSE). It is not part of the site's CC0 data.

`pnpm gen:api` builds `public/api/accepted-readings.json` from it, the readings that 粵拼字梯 accepts:

- only readings marked 預設 or 常用, and not 變調
- only readings of one syllable
- plus the site's own additions, in `src/features/jyutping/lib/acceptedReadings.ts`

To update it, copy `char.csv` from a newer commit, change the commit above, and run `pnpm check`, as a commit of its own.
