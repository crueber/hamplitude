/**
 * Per-article social cards (og:image). scripts/make-brand-assets.ts renders public/og/<article path>.jpg and records each
 * card's hash in src/data/og-cards.json. seo.ts uses a card only when its recorded hash matches the article's current title,
 * summary and section, so a new or renamed article falls back to the site-wide og.png until `bun run cards` is re-run.
 *
 * Cards are laid out at 1200x630 CSS pixels and captured at 2x (2400x1260) so X and other previews stay sharp on retina.
 */
export const CARD_VERSION = 2

/** CSS layout size of every social card (and of public/og.png). */
export const CARD_LAYOUT = { width: 1200, height: 630 } as const
/** Rendered pixel size: 2x the layout. og:image:width / height and JSON-LD must use these. */
export const CARD_SIZE = { width: 2400, height: 1260 } as const

export interface CardInput { title: string; summary: string; section: string; adjacent?: boolean }

/** FNV-1a over the card's visible text: changes whenever the card would look different. */
export function cardHash(c: CardInput): string {
  const s = [CARD_VERSION, c.title, c.summary, c.section, c.adjacent ? 1 : 0].join('\u0001')
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0
  return h.toString(36)
}

export const cardFile = (articlePath: string) => `og/${articlePath}.jpg`

/** FNV-1a over the bytes of public/og.png, used as the site card's ?v= cache-buster. */
export function siteOgHash(bytes: Uint8Array): string {
  let h = 0x811c9dc5
  for (let i = 0; i < bytes.length; i++) h = Math.imul(h ^ bytes[i], 0x01000193) >>> 0
  return h.toString(36)
}
