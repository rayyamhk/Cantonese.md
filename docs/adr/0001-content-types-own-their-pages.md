# 1. Content types own their pages

Date: 2026-12-07

## Status

Accepted. The shared data layer through the registry is superseded by [ADR 0002](./0002-organize-by-feature-without-a-content-type-registry.md); content types still own their pages.

## Context

Every content type used to share one list page and one entry page: `src/pages/[contentType]/index.tsx` and `src/pages/[contentType]/[fileName].tsx`. Each part that differed between content types came from a hook in `renderers`, such as the introduction on the list page and the heading of an entry page.

There has only ever been one content type, idioms, so the shared template was really an idiom page with a layer of indirection. The first feature that only idioms need, a guessing game on the list page, would have needed one more hook that every other content type must fill in or leave empty. Future content types will differ in real ways: proverbs have no answer half, and some content may suit a table better than cards. A shared template either grows a hook for every difference or forces every content type into the layout of idioms.

## Decision

Each content type owns its pages, in `src/pages/<type>/index.tsx` and `src/pages/<type>/[fileName].tsx`. The pages are built from shared components, such as `EntryList`, `HeroSection`, `Suggestions` and `MarkdownRenderer`, and get their data from `routeHandlers`, which take the content type.

The data layer stays shared, because it works the same whatever an entry holds: the registry, entries, entry history, entry selection, entry search, SEO, addresses, the sitemap and `gen:content`.

`renderers` keeps only what shared components need from every content type, such as its card in a list, in search and in suggestions. Anything that only one page shows belongs in that page.

## Consequences

- A feature for one content type goes into that content type's pages, without a new hook for every other one.
- Adding a content type means writing two short pages as well as its configuration. A unit test fails until both exist.
- Content types can drift apart in layout. Shared components keep the common parts consistent; anything that should look the same everywhere belongs in a shared component, not in each page.
- Addresses don't change: `/<type>` and `/<type>/<fileName>`.
