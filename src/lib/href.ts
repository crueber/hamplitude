/**
 * Canonical internal URLs. Every prerendered page lives at <path>/index.html on GitHub Pages, so its real URL ends in a
 * slash and the slash-less form answers 301. Build internal hrefs here so links point straight at the page:
 *   siteHref('/technician/T7C')         → '/technician/T7C/'
 *   siteHref('/general/G5C#transformer') → '/general/G5C/#transformer'   (?query and #hash stay after the slash)
 *   siteHref('/compendium/compendium/x') → '/compendium/x/'              (a doubled compendium prefix is collapsed)
 */
export function siteHref(path: string): string {
  const [, base, rest] = /^([^?#]*)(.*)$/.exec(path)!
  const clean = ('/' + base.replace(/^\/+|\/+$/g, '')).replace(/\/{2,}/g, '/').replace(/^\/compendium(?:\/compendium(?=\/|$))+/, '/compendium')
  return (clean === '/' ? '/' : `${clean}/`) + rest
}

/** Compare two in-app paths ignoring the trailing slash (the prerender renders /x, the browser sits at /x/). */
export const samePath = (a: string, b: string) => (a.replace(/\/+$/, '') || '/') === (b.replace(/\/+$/, '') || '/')

export const classHref = (license: string) => siteHref(`/${license}`)
export const lessonHref = (license: string, group: string, hash?: string) => siteHref(`/${license}/${group}${hash ? `#${hash}` : ''}`)
export const practiceHref = (license: string, group: string) => siteHref(`/${license}/${group}/practice`)
export const examHref = (license: string) => siteHref(`/${license}/exam`)
export const reviewHref = (license: string) => siteHref(`/${license}/review`)
export const browseHref = (license: string) => siteHref(`/browse/${license}`)
