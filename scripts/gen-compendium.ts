/**
 * Generates src/compendium/generated/{search-index,exam-links}.json from the article MDX files.
 * Runs automatically before `dev` and `build`. The generated folder is git-ignored.
 *   search-index.json  [{ p: path, t: title, s: summary, x: plain text }]   (lazy-loaded by the search box)
 *   exam-links.json    { "T9A": ["antennas/wire/half-wave-dipole", ...] }   (powers "Go deeper" on lessons)
 *   descriptions.json  { path: opening paragraph }   (the prerenderer's fallback meta description)
 *   dates.json         { path: [datePublished, dateModified] }   (from git, see scripts/git-dates.ts; {} without history)
 * datePublished can be pinned with `published: YYYY-MM-DD` in an article's frontmatter (for example after a move).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { FLAT } from '../src/compendium/taxonomy'
import { gitDates } from './git-dates'
import { writeOgSiteHash } from './og-site-hash'

const ROOT = resolve(import.meta.dir, '..')
writeOgSiteHash(ROOT)
const OUT = join(ROOT, 'src/compendium/generated')
mkdirSync(OUT, { recursive: true })

const plain = (mdx: string) =>
  mdx
    .replace(/^import .*$/gm, ' ')
    .replace(/<ExamLink[^>]*\/>/g, ' ')
    .replace(/<Facts[\s\S]*?\/>/g, (m) => [...m.matchAll(/\[\s*'([^']*)'\s*,\s*'([^']*)'/g)].map((x) => `${x[1]} ${x[2]}`).join('. '))
    .replace(/<[^>]+>/g, ' ')
    .replace(/[`*_#>|]/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\{[^}]*\}/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/** First real prose paragraph of an article, as plain text: the best meta description. */
function lead(mdx: string): string {
  const body = mdx.replace(/^import .*$/gm, '')
  for (const block of body.split(/\n\s*\n/)) {
    const b = block.trim()
    if (!b || /^(<|\||#|-|\*\s|\d+\.|>|`)/.test(b)) continue
    const t = b
      .replace(/<Ref[^>]*>([^<]*)<\/Ref>/g, '$1').replace(/<[^>]+>/g, '')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim()
    if (t.length >= 40) return t
  }
  return ''
}

const history = gitDates(ROOT)
const dates: Record<string, [string, string]> = {}
const leads: Record<string, string> = {}
const index: { p: string; t: string; s: string; x: string }[] = []
const examLinks: Record<string, string[]> = {}
let written = 0
for (const a of FLAT) {
  const f = join(ROOT, 'src/compendium/content', `${a.path}.mdx`)
  let text = ''
  if (existsSync(f)) {
    const mdx = readFileSync(f, 'utf8')
    text = plain(mdx).slice(0, 5000)
    leads[a.path] = lead(mdx)
    const g = history?.get(`src/compendium/content/${a.path}.mdx`)
    const pinned = /^---\n[\s\S]*?^published:\s*['"]?(\d{4}-\d{2}-\d{2})['"]?\s*$[\s\S]*?^---$/m.exec(mdx)?.[1]
    if (g) dates[a.path] = [pinned ?? g.first, g.last]
    written++
    for (const m of mdx.matchAll(/<ExamLink\s+groups="([^"]+)"/g))
      for (const g of m[1].split(/[\s,]+/).filter(Boolean)) (examLinks[g] ??= []).push(a.path)
  }
  index.push({ p: a.path, t: a.title, s: a.summary, x: text })
}
writeFileSync(join(OUT, 'search-index.json'), JSON.stringify(index))
writeFileSync(join(OUT, 'exam-links.json'), JSON.stringify(examLinks))
writeFileSync(join(OUT, 'descriptions.json'), JSON.stringify(leads))
writeFileSync(join(OUT, 'dates.json'), JSON.stringify(dates))
console.log(`compendium: ${written}/${FLAT.length} articles indexed, ${Object.keys(examLinks).length} exam groups linked, ${Object.keys(dates).length} dated from git`)
