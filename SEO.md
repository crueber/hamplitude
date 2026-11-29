# Search engines and analytics

## What the build already does

The site is a single-page app, but every indexable page is **prerendered to static HTML** at build time
(`scripts/prerender.ts`), so crawlers get full content without running JavaScript, and the browser then hydrates it.

| | |
|---|---|
| Real URLs | `/technician/T5D/`, `/compendium/antennas/wire/half-wave-dipole/` (not `#/…`: search engines ignore everything after `#`) |
| Pages | 527 indexable: home, about, acknowledgements, 3 license pages, 3 practice exams, 3 question banks, 120 lessons, the compendium home, 13 sections, 54 subsections, 327 articles |
| Per-page head | unique `<title>`, meta description, canonical URL, `robots`, Open Graph + Twitter cards |
| Descriptions | hand-written where they exist: home (the canonical site description), About ("Who makes Hamplitude and why: Christopher Rueber, N0ZSY, built this free ham radio study site from the official FCC exam question pools."), the 3 license pages, and each lesson's `description` in its JSON (100-160 characters, ends with a full stop, `bun run validate` checks it). An article can add one as an optional fourth field of its taxonomy entry (same 100-160 character rule, checked by `bun run validate`); articles without one still fall back to their opening paragraph, clipped. |
| Dates | from git (`scripts/git-dates.ts`): sitemap `<lastmod>` is each page's source file's last commit; articles carry `datePublished` (first commit, or `published:` in frontmatter) and `dateModified` (last commit) in JSON-LD and a visible "Last updated" line. Needs full history: CI checks out with `fetch-depth: 0`, and a shallow clone leaves the dates out. |
| Social cards | one 2400x1260 (2x) card per article in `public/og/` (`bun run cards`), with a specific `og:image:alt` and matching `og:image:width` / `height`; every other page uses `og.png` at the same size, cache-busted with a content hash (`?v=`) |
| Author | articles name Christopher Rueber as a `Person` whose `url` is the About page (`/about/`); his name, call sign, photo and profiles (`sameAs`) live in `src/lib/author.ts`, which the About page also renders, so the two match |
| Structured data | JSON-LD: `WebSite`, `AboutPage` (About, with the author `Person`), `Course`, `LearningResource` (lessons), `Article` (compendium) and `BreadcrumbList` |
| Discovery | `sitemap.xml`, `robots.txt`, internal links from the compendium index pages, `site.webmanifest` |
| Not indexed | practice, review, exam, settings, question bank (`noindex`; they're served by `404.html` as an SPA fallback) |
| Fast notification | **IndexNow** ping after each deploy (Bing, and through it DuckDuckGo; also Yandex, Naver, Seznam) |

Metadata for every URL is produced in one place, `src/lib/seo.ts`, used by both the prerenderer and client-side navigation.
`bun run brand` regenerates the social card (`og.png`), the icons and the article cards; `bun run cards` only the article cards. `bun scripts/hydration-check.ts` verifies every prerendered
page loads and hydrates without errors (needs `bun run build` and `bunx vite preview --port 4173`).

## Going live on hamplitude.net

The site builds for one of two homes, chosen by whether **`public/CNAME`** exists:

* absent → GitHub project page, `https://crueber.github.io/hamplitude/` (assets under `/hamplitude/`)
* present → custom domain at the root, `https://hamplitude.net/` (assets under `/`), canonical URLs and the sitemap use the domain

Do these together, because the base path changes:

1. **DNS** at your registrar. For the apex domain add four `A` records to GitHub Pages
   (`185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`) and, optionally, the matching `AAAA` records
   (`2606:50c0:8000::153` through `2606:50c0:8003::153`). For `www`, add a `CNAME` to `crueber.github.io`.
   (Check GitHub's "Managing a custom domain for your GitHub Pages site" page in case the addresses have changed.)
2. **GitHub → Settings → Pages → Custom domain**: enter `hamplitude.net`, save, and tick **Enforce HTTPS** once the certificate is issued.
3. **Commit `public/CNAME`** containing exactly `hamplitude.net` and push. The next deploy builds for the root, and the IndexNow job starts running.

## Tell the search engines (one-time, needs your accounts)

* **Google Search Console** (search.google.com/search-console): add `hamplitude.net` as a *Domain* property (verify with a DNS `TXT` record),
  or as a *URL prefix* property and put the verification token in `seo.config.json` → `googleSiteVerification`.
  Then **Sitemaps → add `https://hamplitude.net/sitemap.xml`**. This also gives you search queries, impressions and indexing problems.
* **Bing Webmaster Tools** (bing.com/webmasters): "Import from Google Search Console" is the quickest, or add the site and put the
  token in `seo.config.json` → `bingSiteVerification`. Submit the same sitemap. Bing feeds DuckDuckGo, Ecosia and others.
* **DuckDuckGo, Brave, Ecosia**: no console exists; they pick the site up from Bing/their own crawlers via the sitemap and `robots.txt`.
* Optional: Yandex Webmaster and Naver Search Advisor, if you want those markets.

Useful checks once live: Google's *Rich Results Test* and *URL Inspection*, validator.schema.org for the JSON-LD, and a
link-preview debugger for the social card. New sites can take days to weeks to appear; the sitemap and IndexNow speed that up.

## Analytics

The site uses a self-hosted **Umami** tracker (cookieless, no personal data, so no consent banner is needed, which matters because the
site promises that progress stays in the visitor's browser). GoatCounter was removed.

### Umami (self-hosted)

`index.html` also loads the Umami tracker from `https://umami.packden.us/script.js` (with this site's `data-website-id`). Because every
prerendered page and `404.html` is built from `index.html`, the tag is on every page. Umami counts client-side navigation itself. Test and
check scripts that load real pages should block `umami.packden.us` (as `scripts/hydration-check.ts` does) so they are not counted as visits.
