# App shell

`Layout` frames every page with the header, the footer and the SEO tags. Each page renders it itself, with its own `seo`. What every page needs before that, such as the fonts, the query client and the theme script, is in `_app.tsx` and `_document.tsx` in `src/pages/`.

## Adding a page

1. **Write the page** in its feature's `pages/`, with its `<Page>Seo.ts`, and re-export it from `src/pages/`. See [Folders and Tests](../../../docs/style-guide.md#folders-and-tests).
2. **Add its address** to `addresses` and `staticPageAddresses` in `src/lib/addresses.ts`. This puts it in the sitemap and gives it its cache headers. A unit test fails until you do.
3. **Link to it** from `menus` or `navItems` in `Header.tsx`. The wide and the phone header both use them. A Jyutping page goes in `jyutpingProducts` in [`jyutping`](../jyutping/lib/jyutpingProducts.ts) instead, which the 粵拼 menu lists.
4. **Add it** to `tests/browser/pages.test.ts`, which opens each page and looks for errors. No test notices if you forget.

`pnpm test:site` then checks the built page, such as its title, its one `h1` and its links.

## Pictures in link previews

A page without an `imageUrl` in its SEO shows the site's banner. One of its own must be a PNG of 1200 × 630, as `SEO.tsx` says so of every picture.
