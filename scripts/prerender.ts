/**
 * Static site generation. Runs after `vite build` and `vite build --ssr`:
 * renders every indexable route to dist/<route>/index.html with full content and SEO tags, so crawlers get real
 * pages without running JavaScript, and the browser hydrates them. Also writes sitemap.xml, robots.txt,
 * site.webmanifest, 404.html (the SPA fallback for unknown paths) and the IndexNow key file. App routes (practice exam,
 * smart practice, group practice, settings) are prerendered too, so every link on the site answers 200.
 */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { siteConfig } from '../site.config.ts'
import seoConfig from '../seo.config.json'
import { gitDates, newest } from './git-dates'

const ROOT = resolve(import.meta.dir, '..')
const site = siteConfig(ROOT)
const DIST = join(ROOT, 'dist')
const ssr = await import(pathToFileURL(join(ROOT, 'dist-ssr/entry-server.js')).href)
const template = readFileSync(join(DIST, 'index.html'), 'utf8')
const leads: Record<string, string> = JSON.parse(readFileSync(join(ROOT, 'src/compendium/generated/descriptions.json'), 'utf8'))

const extraLinks = [
  `<link rel="icon" href="${site.base}favicon.ico" sizes="48x48">`,
  `<link rel="apple-touch-icon" href="${site.base}apple-touch-icon.png">`,
  `<link rel="manifest" href="${site.base}site.webmanifest">`,
].join('\n    ')

function assemble(seo: unknown, body: string, prerenderedPath: string | null): string {
  let h = template
    .replace(/<title>[\s\S]*?<\/title>\s*/, '')
    .replace(/<meta name="description"[^>]*>\s*/, '')
    .replace('</head>', `    ${ssr.headHtml(seo)}\n    ${extraLinks}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${body}</div>`)
  // the page records which URL it was rendered for, so the browser only hydrates it when it is really at that URL
  if (prerenderedPath !== null) h = h.replace('<html lang="en">', `<html lang="en" data-prerendered data-pre-path="${site.base.replace(/\/$/, '')}${prerenderedPath === '/' ? '/' : prerenderedPath + '/'}">`)
  return h
}

const write = (rel: string, data: string) => {
  const f = join(DIST, rel)
  mkdirSync(dirname(f), { recursive: true })
  writeFileSync(f, data)
}

// ---- pages ----
const paths: string[] = ssr.allPages()
// app routes (smart practice, group practice, settings): real 200 pages with a readable intro, but noindex and not in the sitemap
const appPaths: string[] = ssr.appPages()
let largest = { path: '', bytes: 0 }
let total = 0
const failures: string[] = []

async function one(path: string) {
  const { html, status } = await ssr.render(path)
  const seo = ssr.seoFor(path)
  // an article's opening paragraph makes a far better description than its one-line summary
  const lead = path.startsWith('/compendium/') && !seo.handWritten ? leads[path.replace('/compendium/', '')] : ''
  if (lead) seo.description = ssr.clip(lead.length >= 80 ? lead : `${seo.description} ${lead}`)
  const noindex = /noindex/.test(seo.robots ?? '')
  if (noindex !== appPaths.includes(path)) throw new Error(noindex ? 'sitemap page is noindex' : 'app page is indexable')
  if (status !== 200 || !html.includes('<h1')) throw new Error(`bad render (status ${status}, ${html.includes('<h1') ? 'has' : 'no'} <h1>)`)
  const out = assemble(seo, html, path)
  write(path === '/' ? 'index.html' : `${path}/index.html`, out)
  total += out.length
  if (out.length > largest.bytes) largest = { path, bytes: out.length }
}

const t0 = Date.now()
const everything = [...paths, ...appPaths]
for (let i = 0; i < everything.length; i += 8)
  await Promise.all(everything.slice(i, i + 8).map((p) => one(p).catch((e) => failures.push(`${p}: ${e instanceof Error ? e.message : e}`))))
if (failures.length) {
  console.error(`prerender failed for ${failures.length} page(s):\n  ${failures.slice(0, 15).join('\n  ')}`)
  process.exit(1)
}

// ---- SPA fallback (GitHub Pages serves 404.html for unknown paths) ----
write('404.html', assemble(ssr.seoFor('/404'), '', null))

// ---- sitemap, robots, manifest, IndexNow key ----
// <lastmod> is the last git commit of the files each page is built from (not the build date), so it only moves when
// the page really changed. Listing pages take the newest article they list. No history (shallow clone) = no lastmod.
const history = gitDates(ROOT)
const tracked = history ? [...history.keys()] : []
function sourcesOf(p: string): string[] {
  if (p === '/') return ['src/pages/Home.tsx', 'src/pages/home-data.ts']
  if (p === '/about') return ['src/pages/About.tsx', 'src/lib/author.ts']
  if (p === '/acknowledgements') return ['src/pages/Acknowledgements.tsx', 'src/data/contributors.json']
  if (p.startsWith('/compendium')) {
    const rest = p.replace(/^\/compendium\/?/, '')
    const exact = `src/compendium/content/${rest}.mdx`
    if (rest.split('/').length === 3) return [exact]
    const prefix = rest ? `src/compendium/content/${rest}/` : 'src/compendium/content/'
    return tracked.filter((f) => f.startsWith(prefix) && f.endsWith('.mdx') && existsSync(join(ROOT, f)))
  }
  const [lic, group] = p.split('/').filter(Boolean)
  if (lic === 'browse') return ['src/pages/Browse.tsx', `src/data/pools/${group}.json`]
  if (group === 'exam') return ['src/pages/Practice.tsx', 'src/pages/ToolAbout.tsx', 'src/components/ExamRunner.tsx', `src/data/pools/${lic}.json`]
  if (!group) return ['src/pages/License.tsx', `src/data/pools/${lic}.json`]
  return [`src/content/${lic}/${group}.mdx`, `src/content/${lic}/${group}.json`]
}
let dated = 0
const urls = paths.map((p) => {
  const lastmod = newest(history, sourcesOf(p))
  if (lastmod) dated++
  return `  <url><loc>${ssr.canonicalUrl(p)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`
})
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`)
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`)
write('site.webmanifest', JSON.stringify({
  name: 'Hamplitude', short_name: 'Hamplitude', lang: 'en',
  description: 'Visual, concept-first ham radio exam prep and a free ham radio compendium.',
  start_url: site.base, scope: site.base, display: 'standalone', background_color: '#0b1218', theme_color: '#0b1218',
  icons: [
    { src: `${site.base}icon-192.png`, sizes: '192x192', type: 'image/png' },
    { src: `${site.base}icon-512.png`, sizes: '512x512', type: 'image/png' },
  ],
}, null, 2))
if (seoConfig.indexNowKey) write(`${seoConfig.indexNowKey}.txt`, seoConfig.indexNowKey)

const mb = (n: number) => (n / 1e6).toFixed(1)
console.log(`prerendered ${paths.length} indexable + ${appPaths.length} noindex app pages in ${((Date.now() - t0) / 1000).toFixed(1)}s (${mb(total)} MB HTML; largest ${largest.path} ${(largest.bytes / 1e3).toFixed(0)} KB)`)
console.log(`site: ${site.url}/  (base ${site.base})  ·  wrote 404.html, sitemap.xml (${dated}/${paths.length} dated from git), robots.txt, site.webmanifest`)
void statSync
