/**
 * Canonical internal URLs. Every prerendered page lives at <path>/index.html on GitHub Pages, so its real URL ends in a
 * slash and the slash-less form answers 301. Build internal hrefs here so links point straight at the page:
 *   siteHref('/technician/T7C')         → '/technician/T7C/'
 *   siteHref('/general/G5C#transformer') → '/general/G5C/#transformer'   (?query and #hash stay after the slash)
 *   siteHref('/compendium/compendium/x') → '/compendium/x/'              (a doubled compendium prefix is collapsed)
 *
 * Non-page URLs are left alone (no trailing slash is added):
 *   siteHref('mailto:a@b.com')          → 'mailto:a@b.com'
 *   siteHref('tel:+15555550100')        → 'tel:+15555550100'
 *   siteHref('https://example.com/x')   → 'https://example.com/x'
 *   siteHref('/og.png')                 → '/og.png'
 */
const HAS_SCHEME = /^[a-z][a-z0-9+.-]*:/i
const HAS_FILE_EXT = /\.[a-z0-9]{1,10}$/i

export function siteHref(path: string): string {
  if (HAS_SCHEME.test(path)) return path
  const [, base, rest] = /^([^?#]*)(.*)$/.exec(path)!
  const clean = ('/' + base.replace(/^\/+|\/+$/g, '')).replace(/\/{2,}/g, '/').replace(/^\/compendium(?:\/compendium(?=\/|$))+/, '/compendium')
  if (clean === '/') return '/' + rest
  if (HAS_FILE_EXT.test(clean)) return clean + rest
  return `${clean}/` + rest
}

/** Compare two in-app paths ignoring the trailing slash (the prerender renders /x, the browser sits at /x/). */
export const samePath = (a: string, b: string) => (a.replace(/\/+$/, '') || '/') === (b.replace(/\/+$/, '') || '/')

export const classHref = (license: string) => siteHref(`/${license}`)
export const lessonHref = (license: string, group: string, hash?: string) => siteHref(`/${license}/${group}${hash ? `#${hash.replace(/^#/, '')}` : ''}`)
export const practiceHref = (license: string, group: string) => siteHref(`/${license}/${group}/practice`)
export const examHref = (license: string) => siteHref(`/${license}/exam`)
export const reviewHref = (license: string) => siteHref(`/${license}/review`)
export const browseHref = (license: string) => siteHref(`/browse/${license}`)
