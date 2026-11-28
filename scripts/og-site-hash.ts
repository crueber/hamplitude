import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { siteOgHash } from '../src/lib/og-card'

export const OG_SITE_JSON = 'src/data/og-site.json'

export function readPublicOgHash(root: string): string {
  return siteOgHash(new Uint8Array(readFileSync(join(root, 'public/og.png'))))
}

/** Record the content hash of public/og.png so seo.ts can cache-bust /og.png?v=. */
export function writeOgSiteHash(root: string): string {
  const hash = readPublicOgHash(root)
  writeFileSync(join(root, OG_SITE_JSON), JSON.stringify({ hash }) + '\n')
  return hash
}
