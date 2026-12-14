# Home page

The page at `/`. Two things are not what they seem:

- **每日一語 is fixed text**, always 阿茂整餅. It doesn't change by the day, or with the idiom's file.
- **The idioms at the bottom are the newest four**, set when the site is built. 換一批 shows random ones instead. They come from `IdiomSuggestions` in [`idioms`](../idioms/README.md), which every idiom's page shows too.

Search engines take the site's name and logo from this page, so `pageSeo` describes the site here and on no other page.

關於我哋 and 點樣貢獻 are only copy, so they are whole in `src/pages/`.
