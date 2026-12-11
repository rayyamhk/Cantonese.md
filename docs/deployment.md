# Deployment

> How a change reaches cantonese.md, and how to check that it did.

## What a Push Does

- **A pull request** gets its own preview on `pages.dev`. One from a fork does not, because GitHub gives it no secrets.
- **A push to `main`** deploys to production as soon as the checks pass. No one is asked to approve it.

The [CI/CD workflow](../.github/workflows/ci-cd-pipeline.yaml) deploys production in this order:

1. Check and build the site, with the same steps as `pnpm check`.
2. Deploy `out/` to Cloudflare Pages.
3. Purge the cache, so readers get the new version.
4. Wait 60 seconds and purge again. Some Cloudflare servers keep the old version for a while after the deploy, and a page requested in that time is cached again.
5. Check that cantonese.md serves the new build, with `pnpm test:production`. It runs only when both purges succeeded.
6. Check the deployment on its own `pages.dev` address, with `pnpm test:deployment`. It runs even when a purge failed.

A pull request runs steps 1, 2 and 6. A newer push to the same branch cancels a run that is still in progress. Every run downloads Chromium for the browser tests, so nothing can be deployed while that download is down.

## Checks After a Deploy

A failure in either check fails the run, but the new version stays online.

**`pnpm test:deployment <url>`** requests a few pages, the public JSON, `robots.txt`, `sitemap.xml`, a script, an image, an unknown address and /jyutping, which redirects to 粵拼練習 ([ADR 0003](./adr/0003-send-jyutping-to-the-practice-for-now.md)), and compares their status, content type and cache headers with those written out in [test-deployment.ts](../src/scripts/test-deployment.ts). It tries again for about a minute, then lists every difference. When you change the headers in [generate-staticFiles.ts](../src/scripts/generate-staticFiles.ts), change them there too. It refuses `cantonese.md`, since a request there before the second purge could cache an old page (see below).

**`pnpm test:production <url>`** compares the build id of the home page, the list page and an entry page on cantonese.md with that of the deployment at `<url>`, and tries again for about a minute.

- **"still serves an old version"**: a Cloudflare server kept the old pages after both purges. Re-run all jobs of the workflow on GitHub, which builds, deploys and purges again. Re-running only the deploy job works for one day, as long as the build is kept.
- **"could not check"**: cantonese.md did not answer with a page, for example with 403 or 503. A 403 can mean that Cloudflare's bot protection now refuses requests from CI. Check the pages by hand in a browser; do not weaken the bot protection to make the test pass.

## Check Production by Hand

Cloudflare keeps pages for up to 7 days (see `_headers` in [generate-staticFiles.ts](../src/scripts/generate-staticFiles.ts)). A request to cantonese.md before the second purge can therefore keep an old page online for days.

1. **Wait** until the step "Purge Cloudflare Cache via API" has finished. Until then, request only `https://cantonese-md.pages.dev`, which always serves the latest production deploy and does not fill that cache.
2. **Read the new build id** from `pages.dev`:

   ```bash
   curl -s https://cantonese-md.pages.dev/ | grep -o '"buildId":"[^"]*"'
   ```

3. **Compare** it with the build id of each changed page on cantonese.md.

## Expected Differences in Production

These come from Cloudflare and are not bugs in the site:

- **The email address on `/contribute`** is rewritten by Email Obfuscation, which makes React report error #418. `pages.dev` does not do this.
- **Prefetched scripts** may be answered with 503 and the header `cf-speculation-refused`. A normal request for the same file returns 200.
