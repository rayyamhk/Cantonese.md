# 3. Send /jyutping to 粵拼練習 for now

Date: 2026-12-10

## Status

Accepted.

## Context

Until December 2026, /jyutping was 粵拼練習, the Jyutping practice. When the converter arrived, the practice moved to /jyutping/practice and the converter went to /jyutping/converter. For a short while /jyutping became a hub with a card for each tool. The maintainer did not want the hub yet, so it was removed, and the header leads to each tool from a 粵拼 menu instead.

/jyutping still has readers: links shared before the move, bookmarks, and search engines that indexed the practice there. Without a page, they would land on 404.

A hub, or another page, may come back at /jyutping later.

## Decision

/jyutping redirects to /jyutping/practice with **302**, a temporary redirect.

- **Temporary, not permanent.** Browsers keep a 301 or 308 for good and never ask again, so a reader who once followed it would never see a page that comes back at /jyutping. Search engines treat a long-standing 302 much like a permanent one, so little ranking is lost.
- **Both /jyutping and /jyutping/.** Cloudflare Pages matches each form of an address on its own.
- **One list.** `redirects` in `src/lib/addresses.ts` lists them. `generate-staticFiles.ts` writes them to `_redirects`, which Cloudflare Pages follows. `serve.ts` follows the same file, so the browser tests see what production does. `test-deployment.ts` writes the one for /jyutping out again, so that a mistake in the list can't change what's expected.

## Consequences

- Old links to the practice keep working.
- To put a page back at /jyutping: add it to `src/pages`, delete the rule from `redirects`, and change the check in `test-deployment.ts`. Readers who followed the redirect get the new page on their next visit, since nothing kept the 302.
- Another address that moves can follow the same path: a rule in `redirects`, then a check in `test-deployment.ts`.
