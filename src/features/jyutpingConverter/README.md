# 粵拼轉換器

The page at `/jyutping/converter`. A reader types any text and gets its Jyutping, shown above each character and as plain text to copy or listen to.

It shows the one reading that to-jyutping picks for each character in context, and says that it may be wrong. It has no list of readings of its own and uses nothing from [`jyutping`](../jyutping/README.md).

The conversion engine is not in this folder. `src/lib/jyutpingConverter.ts` loads to-jyutping, which is large, only when a page first needs it, and `src/lib/jyutpingConverterQuery.ts` shares that load with every page. `lib/jyutpingConversion.ts` turns the text into the segments that `JyutpingConverter` draws.
