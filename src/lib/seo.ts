/**
 * Per-URL SEO metadata, shared by the build-time prerenderer (which writes it into each page's <head>)
 * and the browser (which keeps it current during client-side navigation).
 */
import { LICENSES, POOLS, allGroups, getGroup, isLicense } from '@/data'
import { getGroupContent } from '@/content'
import { FLAT, SECTIONS, getArticle, getSection, getSub } from '@/compendium/taxonomy'
import { articleDates } from '@/compendium/dates'
import { CARD_SIZE, cardFile, cardHash } from '@/lib/og-card'
import ogCards from '@/data/og-cards.json'
import ogSite from '@/data/og-site.json'
import seoConfig from '../../seo.config.json'
import { AUTHOR_CALLSIGN, AUTHOR_NAME, AUTHOR_PHOTO, AUTHOR_PROFILES, SITE_PROFILES } from '@/lib/author'

export const SITE_NAME = 'Hamplitude'
export const SITE_URL: string = __SITE_URL__
export const OG_IMAGE = `${SITE_URL}/og.png?v=${ogSite.hash}`
/** The site's one canonical description (home meta description and WebSite JSON-LD); reuse it verbatim elsewhere. */
export const SITE_DESCRIPTION = 'Understand amateur radio instead of memorizing it: concept-first lessons built from the official FCC question pools, and a free compendium of concept articles.'
const OG_ALT = 'Hamplitude: do not memorize ham radio, understand it'
const cards: Record<string, string> = ogCards

export interface Seo {
  title: string
  description: string
  /** path without base, e.g. "/technician/T5D" */
  path: string
  /** set for pages that should not be indexed */
  robots?: string
  type: 'website' | 'article'
  jsonLd: object[]
  /** true when the description was written by hand, so the prerenderer keeps it */
  handWritten?: boolean
  /** social card; the site-wide og.png when absent */
  image?: { url: string; alt: string }
}

/** Canonical URL. GitHub Pages serves folders with a trailing slash, so canonical URLs have one too. */
export const canonicalUrl = (path: string) => SITE_URL + (path === '/' ? '/' : path.replace(/\/+$/, '') + '/')

/** Cut at a word boundary, for meta descriptions (search engines show roughly 155-160 characters). */
export function clip(s: string, n = 158): string {
  const t = s.replace(/\s+/g, ' ').trim()
  if (t.length <= n) return t
  const cut = t.slice(0, n - 1)
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.\-–—\s]+$/, '') + '…'
}

const NOINDEX = 'noindex, follow'

/** Hand-written meta descriptions for compendium section hubs, by section slug. */
const SECTION_DESCRIPTIONS: Record<string, string> = {
  reference: 'Ham radio reference: propagation tools, spotting networks, callbooks, repeater directories, band charts, band plans, coax loss, formulas and a glossary.',
}

function breadcrumb(items: [string, string][]): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: canonicalUrl(path) })),
  }
}

const publisher = { '@type': 'Organization', name: SITE_NAME, url: `${SITE_URL}/`, sameAs: SITE_PROFILES.filter((p) => p.sameAs !== false).map((p) => p.url) }
/** The articles' named author: his About page, plus the same profiles that page lists. */
const author = {
  '@type': 'Person', name: AUTHOR_NAME, alternateName: AUTHOR_CALLSIGN, url: canonicalUrl('/about'), image: `${SITE_URL}/${AUTHOR_PHOTO}`,
  identifier: { '@type': 'PropertyValue', propertyID: 'Amateur radio call sign', value: AUTHOR_CALLSIGN },
  sameAs: AUTHOR_PROFILES.map((p) => p.url),
}
const titleCase = (s: string) => s.toLowerCase().replace(/(^|\s|-|\/)([a-z])/g, (_, a, b) => a + b.toUpperCase()).replace(/\bAnd\b/g, 'and')

export const articleTotal = FLAT.length

export function seoFor(rawPath: string): Seo {
  const path = '/' + rawPath.split(/[?#]/)[0].split('/').filter(Boolean).join('/')
  const parts = path.split('/').filter(Boolean)
  const none = (title: string): Seo => ({ title: `${title} | ${SITE_NAME}`, description: 'Hamplitude: visual, concept-first ham radio exam prep and a free ham radio compendium.', path, robots: NOINDEX, type: 'website', jsonLd: [] })

  // home
  if (parts.length === 0) {
    return {
      title: `${SITE_NAME}: don't memorize ham radio, understand it`,
      description: SITE_DESCRIPTION,
      path, type: 'website',
      jsonLd: [{
        '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, url: `${SITE_URL}/`, inLanguage: 'en',
        description: SITE_DESCRIPTION,
        publisher,
      }],
    }
  }

  if (parts[0] === 'about' && parts.length === 1) {
    return {
      title: `About: ${AUTHOR_NAME}, ${AUTHOR_CALLSIGN} | ${SITE_NAME}`,
      description: 'Who makes Hamplitude and why: Christopher Rueber, N0ZSY, built this free ham radio study site from the official FCC exam question pools.',
      path, type: 'website',
      jsonLd: [{
        '@context': 'https://schema.org', '@type': 'AboutPage', name: `About ${SITE_NAME}`, url: canonicalUrl(path), inLanguage: 'en',
        description: SITE_DESCRIPTION,
        isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: `${SITE_URL}/`, description: SITE_DESCRIPTION, publisher },
        mainEntity: author,
      },
      breadcrumb([['Home', '/'], ['About', '/about']])],
    }
  }

  if (parts[0] === 'acknowledgements' && parts.length === 1) {
    return {
      title: `Acknowledgments | ${SITE_NAME}`,
      description: clip('The people behind Hamplitude: the family who inspired it, the creators who help bring newcomers into amateur radio, and its open-source contributors.'),
      path, type: 'website',
      jsonLd: [{ '@context': 'https://schema.org', '@type': 'WebPage', name: 'Acknowledgments', url: canonicalUrl(path), inLanguage: 'en', isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: `${SITE_URL}/` } },
        breadcrumb([['Home', '/'], ['Acknowledgments', '/acknowledgements']])],
    }
  }

  // compendium
  if (parts[0] === 'compendium') {
    const [, sec, sub, art] = parts
    if (!sec) {
      return {
        title: `Ham radio compendium: antennas, radios, modes, electronics | ${SITE_NAME}`,
        description: clip(`${articleTotal} short, visual articles on everything an amateur radio operator should understand: antennas, transceivers, Morse and digital modes, propagation, electronics, safety.`),
        path, type: 'website',
        jsonLd: [breadcrumb([['Home', '/'], ['Compendium', '/compendium']])],
      }
    }
    const s = getSection(sec)
    if (!s) return none('Not found')
    if (!sub) {
      return {
        title: `${s.title}: ham radio compendium | ${SITE_NAME}`,
        description: SECTION_DESCRIPTIONS[s.slug] ?? clip(`${s.blurb} ${s.subs.length} topics, ${s.subs.reduce((n, b) => n + b.articles.length, 0)} articles.`),
        path, type: 'website',
        jsonLd: [breadcrumb([['Home', '/'], ['Compendium', '/compendium'], [s.title, `/compendium/${s.slug}`]])],
      }
    }
    const b = getSub(sec, sub)
    if (!b) return none('Not found')
    if (!art) {
      const n = b.articles.length
      return {
        title: `${b.title} | ${SITE_NAME} compendium`,
        description: clip(`${b.blurb} ${n} article${n === 1 ? '' : 's'}: ${b.articles.slice(0, 4).map((a) => a.title).join(', ')}${n > 4 ? ' and more' : ''}.`),
        path, type: 'website',
        jsonLd: [breadcrumb([['Home', '/'], ['Compendium', '/compendium'], [s.title, `/compendium/${s.slug}`], [b.title, `/compendium/${s.slug}/${b.slug}`]])],
      }
    }
    const a = getArticle(`${sec}/${sub}/${art}`)
    if (!a) return none('Not found')
    const dates = articleDates(a.path)
    const h = cardHash({ title: a.title, summary: a.summary, section: s.title, adjacent: s.adjacent })
    // the article's own card only while it matches the current title and summary (see src/lib/og-card.ts)
    const image = cards[a.path] === h ? { url: `${SITE_URL}/${cardFile(a.path)}?v=${h}`, alt: `${a.title}. ${a.summary.replace(/([^.?!])$/, '$1.')} Hamplitude compendium, ${s.title}.` } : undefined
    return {
      title: `${a.title} | Ham radio compendium`,
      description: a.description ?? clip(a.summary),
      ...(a.description && { handWritten: true }),
      path, type: 'article', image,
      jsonLd: [
        {
          '@context': 'https://schema.org', '@type': 'Article', headline: a.title, description: a.description ?? a.summary, inLanguage: 'en',
          isAccessibleForFree: true, mainEntityOfPage: canonicalUrl(path), url: canonicalUrl(path),
          image: image ? { '@type': 'ImageObject', url: image.url, width: CARD_SIZE.width, height: CARD_SIZE.height, caption: image.alt } : OG_IMAGE,
          ...(dates && { datePublished: dates.published, dateModified: dates.modified }),
          articleSection: s.title, about: b.title, author, publisher,
        },
        breadcrumb([['Home', '/'], ['Compendium', '/compendium'], [s.title, `/compendium/${s.slug}`], [b.title, `/compendium/${s.slug}/${b.slug}`], [a.title, path]]),
      ],
    }
  }

  // exam material
  const [lic, group, extra] = parts
  if (lic === 'settings' && parts.length === 1) return { ...none('Settings'), description: 'Hamplitude settings: answer shuffling, rule citations, theme, and exporting, importing or resetting the study progress saved in this browser.' }
  if (lic === 'browse' && parts.length === 2) {
    if (!isLicense(group)) return none('Not found')
    const p = POOLS[group]
    return {
      title: `${p.name} question pool: all ${p.questions.length} questions with answers | ${SITE_NAME}`,
      description: `All ${p.questions.length} questions in the ${p.name} pool (${p.valid.from.slice(0, 4)}-${p.valid.to.slice(0, 4)}), word for word, with answers, explanations and a link to the lesson for each one.`,
      handWritten: true, path, type: 'website',
      jsonLd: [breadcrumb([['Home', '/'], [`${p.name} class`, `/${group}`], ['Question pool', path]])],
    }
  }
  if (!isLicense(lic)) return none('Not found')
  const pool = POOLS[lic]
  if (!group) {
    const n = allGroups(lic).length
    return {
      title: `${pool.name} class study guide: ${n} visual lessons | ${SITE_NAME}`,
      // hand-written, with the numbers read from the pool so they stay true when the pool changes
      description: `${pool.name} class exam prep: ${n} visual lessons covering all ${pool.questions.length} questions in the ${pool.valid.from.slice(0, 4)}-${pool.valid.to.slice(0, 4)} pool. The exam asks ${pool.exam.questions}; you need ${pool.exam.toPass} to pass.`,
      path, type: 'website',
      jsonLd: [{
        '@context': 'https://schema.org', '@type': 'Course', name: `${pool.name} class amateur radio exam preparation`, inLanguage: 'en',
        description: `Concept-first visual lessons for the ${pool.name} class FCC amateur radio exam, built from the official question pool.`,
        provider: publisher, isAccessibleForFree: true, educationalLevel: `${pool.name} class`,
        hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'online', courseWorkload: 'PT10H' },
      }, breadcrumb([['Home', '/'], [`${pool.name} class`, `/${lic}`]])],
    }
  }
  if (group === 'exam' && !extra) {
    const groups = allGroups(lic).length
    return {
      title: `${pool.name} practice exam: ${pool.exam.questions} questions, ${pool.exam.toPass} to pass | ${SITE_NAME}`,
      description: `Free ${pool.name} practice exam: ${pool.exam.questions} questions drawn one per group from all ${groups} groups of the ${pool.questions.length}-question pool, scored against the real pass line of ${pool.exam.toPass}.`,
      handWritten: true, path, type: 'website',
      jsonLd: [breadcrumb([['Home', '/'], [`${pool.name} class`, `/${lic}`], ['Practice exam', path]])],
    }
  }
  // personal tools (they depend on this browser's saved progress): real pages for people, kept out of the index
  if (group === 'review' && !extra) {
    return { ...none(`${pool.name} smart practice`), description: `${pool.name} smart practice: 15 questions picked by spaced repetition, due questions first, then new ones from lessons you have read.` }
  }
  const info = getGroup(group)
  if (!info || info.license !== lic) return none('Not found')
  if (extra) {
    if (extra !== 'practice' || parts.length > 3) return none('Not found')
    return { ...none(`Practice ${group}: ${getGroupContent(group)?.title ?? info.group.topics.split(';')[0]}`), description: clip(`Practice all ${info.group.questions.length} ${pool.name} questions in group ${group}, weakest first, with an explanation after every answer.`) }
  }
  const c = getGroupContent(group)
  const title = c?.title ?? info.group.topics.split(';')[0]
  const blurb = c?.blurb ?? info.group.topics
  const n = info.group.questions.length
  return {
    title: `${title} (${pool.name} ${group}) | ${SITE_NAME}`,
    description: c?.description ?? clip(`${blurb} Covers ${n} ${pool.name} class exam questions (${group}).`),
    path, type: 'article',
    jsonLd: [
      {
        '@context': 'https://schema.org', '@type': 'LearningResource', name: title, description: blurb, inLanguage: 'en',
        learningResourceType: 'lesson', educationalLevel: `${pool.name} class amateur radio license`, teaches: info.group.topics,
        isAccessibleForFree: true, url: canonicalUrl(path), image: OG_IMAGE, publisher,
        isPartOf: { '@type': 'Course', name: `${pool.name} class amateur radio exam preparation`, url: canonicalUrl(`/${lic}`) },
      },
      breadcrumb([['Home', '/'], [`${pool.name} class`, `/${lic}`], [`${info.sub.id} ${titleCase(info.sub.title)}`, `/${lic}`], [title, path]]),
    ],
  }
}

/** Every URL that should be indexed (prerendered and listed in the sitemap), in a sensible order. */
export function allPages(): string[] {
  const out = ['/', '/about', '/acknowledgements']
  for (const l of LICENSES) { out.push(`/${l}`); for (const g of allGroups(l)) out.push(`/${l}/${g.id}`); out.push(`/${l}/exam`, `/browse/${l}`) }
  out.push('/compendium')
  for (const s of SECTIONS) { out.push(`/compendium/${s.slug}`); for (const b of s.subs) out.push(`/compendium/${s.slug}/${b.slug}`) }
  for (const a of FLAT) out.push(`/compendium/${a.path}`)
  return out
}

/**
 * App routes that are prerendered as real pages (so they answer HTTP 200 with readable content) but are noindex and
 * left out of the sitemap: they depend on this browser's saved progress, and per-group practice would only repeat
 * its lesson page, which is the indexable page for that group.
 */
export function appPages(): string[] {
  const out = ['/settings']
  for (const l of LICENSES) { out.push(`/${l}/review`); for (const g of allGroups(l)) out.push(`/${l}/${g.id}/practice`) }
  return out
}

// ───────────── head tags ─────────────

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const tag = (name: string, content: string, attr = 'name') => `<meta ${attr}="${name}" content="${esc(content)}" data-seo>`

/** The SEO <head> tags as an HTML string (used by the prerenderer). */
export function headHtml(s: Seo): string {
  const url = canonicalUrl(s.path)
  const img = s.image ?? { url: OG_IMAGE, alt: OG_ALT }
  const out = [
    `<title data-seo>${esc(s.title)}</title>`,
    tag('description', s.description),
    `<link rel="canonical" href="${url}" data-seo>`,
    s.robots ? tag('robots', s.robots) : tag('robots', 'index, follow, max-image-preview:large, max-snippet:-1'),
    tag('og:type', s.type, 'property'), tag('og:site_name', SITE_NAME, 'property'), tag('og:locale', 'en_US', 'property'),
    tag('og:title', s.title, 'property'), tag('og:description', s.description, 'property'), tag('og:url', url, 'property'),
    tag('og:image', img.url, 'property'), tag('og:image:width', String(CARD_SIZE.width), 'property'), tag('og:image:height', String(CARD_SIZE.height), 'property'),
    tag('og:image:alt', img.alt, 'property'),
    tag('twitter:card', 'summary_large_image'), tag('twitter:title', s.title), tag('twitter:description', s.description), tag('twitter:image', img.url),
    tag('twitter:image:alt', img.alt),
  ]
  if (seoConfig.googleSiteVerification) out.push(tag('google-site-verification', seoConfig.googleSiteVerification))
  if (seoConfig.bingSiteVerification) out.push(tag('msvalidate.01', seoConfig.bingSiteVerification))
  for (const ld of s.jsonLd) out.push(`<script type="application/ld+json" data-seo>${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`)
  return out.join('\n    ')
}

/** Keeps <head> in step with the URL during client-side navigation. */
export function applySeo(s: Seo) {
  const head = document.head
  head.querySelectorAll('[data-seo]').forEach((n) => n.remove())
  head.querySelectorAll('title, meta[name="description"], link[rel="canonical"]').forEach((n) => n.remove())
  const tmp = document.createElement('div')
  tmp.innerHTML = headHtml(s)
  tmp.querySelectorAll('script').forEach((old) => {
    const el = document.createElement('script')
    el.type = old.type; el.textContent = old.textContent; el.setAttribute('data-seo', '')
    old.replaceWith(el)
  })
  head.append(...tmp.children)
}
