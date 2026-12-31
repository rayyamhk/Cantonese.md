# 5. Log events with a Function and a database

Date: 2026-12-31

## Status

Accepted.

## Context

Nobody can say how many people play 粵拼Ladder or Jyutdle, or how many finish, as both games keep what happened in the reader's browser only. The site is static, so nothing on it can receive a count. Cloudflare Web Analytics, which is on already, has no custom events.

## Decision

**A Cloudflare Pages Function at `/api/tally` adds one row for each event to a log in D1**, Cloudflare's SQLite.

- **It deploys with the site**, at the same address, and needs no package and no third party. Every other request is still answered with a static file.
- **One row for each event, not a daily total**, so that a question nobody thought of yet can be asked of old rows too.
- **One list, `src/lib/tally/events.ts`, says what may be logged**, down to the values of each field. The Function refuses everything else, so nobody can store free text. The table knows no event, so a new one needs no migration.
- **Rows never change.** A trigger refuses an update. A row can be deleted, such as a false event.

**The log says nothing about who.** A row has a time, an event and its fields. The Function stores and logs no ID, IP address, browser or country.

- **The questions don't need it.** How many plays start, and how they end, are counts of events.
- **What is not kept can't leak**, or be used later for something its readers were never told.

Not chosen:

- **Workers Analytics Engine.** It forgets after three months, about as long as it takes to collect 100 plays today.
- **Plausible, Umami or GoatCounter.** They bring a dashboard, but also a third party, and common blocking lists name them.
- **A separate Worker, or moving the site to Workers.** That is a move of its own. The handler takes a `Request` and gives a `Response`, so it would move unchanged.

## Consequences

- The log can't say how many people there are, or what one reader did in order. Either needs a new decision on privacy, not a wider list.
- Anyone can send a valid event, so false ones are possible. If it happens, add a rate limit in Cloudflare and delete the rows.
- An exact time could be matched with Cloudflare's own request log, which does have IP addresses. A coarser time would prevent that for new rows, but rows already logged can't be changed.
