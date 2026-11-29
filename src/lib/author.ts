/**
 * Who makes Hamplitude, in one place: the About page renders these and src/lib/seo.ts builds the author Person and the
 * publisher Organization from them, so the page and its JSON-LD always list the same name, call sign and profiles.
 * Every URL here was checked to belong to Christopher or to Hamplitude (LinkedIn confirmed by Christopher).
 */
export interface Profile {
  /** shown as the link text */
  label: string
  /** shown after the link, e.g. a handle */
  handle?: string
  url: string
  /** false for links that do not identify the account, such as a private invite link: shown on the page, left out of sameAs */
  sameAs?: false
}

export const AUTHOR_NAME = 'Christopher Rueber'
export const AUTHOR_CALLSIGN = 'N0ZSY'
/** his photo (Gravatar), served from public/ */
export const AUTHOR_PHOTO = 'people/n0zsy.jpg'

/** Christopher's own profiles (Person.sameAs). */
export const AUTHOR_PROFILES: Profile[] = [
  { label: 'GitHub', handle: 'crueber', url: 'https://github.com/crueber' },
  { label: 'X', handle: '@crueber', url: 'https://x.com/crueber' },
  { label: 'LinkedIn', handle: 'cwrueber', url: 'https://www.linkedin.com/in/cwrueber' },
  { label: 'Ko-fi', handle: 'crueber', url: 'https://ko-fi.com/crueber' },
  { label: 'GitHub Sponsors', handle: 'crueber', url: 'https://github.com/sponsors/crueber' },
]

/** The Hamplitude Telegram group's invite link (a t.me/+ invite, not a public username), shared with the footer. */
export const TELEGRAM_URL = 'https://t.me/+jKyxHkUB_sYyOGQx'

/** Hamplitude's own accounts (Organization.sameAs, except entries marked sameAs: false). */
export const SITE_PROFILES: Profile[] = [
  { label: 'X', handle: '@hamplitudenet', url: 'https://x.com/hamplitudenet' },
  { label: 'Mastodon', handle: '@hamplitude@mastodon.social', url: 'https://mastodon.social/@hamplitude' },
  { label: 'Bluesky', handle: '@hamplitude.bsky.social', url: 'https://bsky.app/profile/hamplitude.bsky.social' },
  { label: 'Facebook', handle: 'Hamplitude', url: 'https://www.facebook.com/profile.php?id=61595673174526' },
  { label: 'Telegram', handle: 'Hamplitude group', url: TELEGRAM_URL, sameAs: false },
]

export const KEYDOWN_LABS_URL = 'https://github.com/keydownlabs'
