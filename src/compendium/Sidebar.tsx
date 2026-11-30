import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { SectionIcon } from './Icons'
import { Search } from './Search'
import { hasArticle } from './loader'
import { SECTIONS, articleHref } from './taxonomy'

const KEY = 'hamplitude:cmp-nav'
const load = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') } catch { return [] } }

/** Three-level tree: Section > Subsection > Article. Open state persists; the current path is always open. */
const ham = SECTIONS.filter((x) => !x.adjacent)
const alternates = SECTIONS.filter((x) => x.adjacent)

export function Sidebar({ current, onNavigate }: { current: string; onNavigate?: () => void }) {
  const [section, sub] = current.split('/')
  // First render depends only on the URL, so prerendered HTML and hydration agree; saved state merges in after mount.
  const [open, setOpen] = useState<Set<string>>(() => new Set([section, `${section}/${sub}`].filter((k) => !k.startsWith('/') && !k.endsWith('/') && k !== 'undefined' && !k.includes('undefined'))))
  useEffect(() => setOpen((o) => new Set([...o, ...load()])), [])

  useEffect(() => {
    if (!section) return
    setOpen((o) => {
      const n = new Set(o)
      n.add(section)
      if (sub) n.add(`${section}/${sub}`)
      return n
    })
  }, [section, sub])

  const toggle = (k: string) => setOpen((o) => {
    const n = new Set(o)
    n.has(k) ? n.delete(k) : n.add(k)
    try { localStorage.setItem(KEY, JSON.stringify([...n])) } catch { /* ignore */ }
    return n
  })

  const renderSection = (s: (typeof SECTIONS)[number]) => {
  const sOpen = open.has(s.slug)
  return (
    <li key={s.slug} className={s.slug === section ? 'on' : ''}>
      <div className="cmp-row l1">
        <Link to={articleHref(s.slug)} onClick={onNavigate} className="lbl"><SectionIcon name={s.icon} size={18} /><span>{s.title}</span></Link>
        <button className="tog" aria-expanded={sOpen} aria-label={`${sOpen ? 'Collapse' : 'Expand'} ${s.title}`} onClick={() => toggle(s.slug)}><i /></button>
      </div>
      {sOpen && (
        <ul className="cmp-l2">
          {s.subs.map((b) => {
            const k = `${s.slug}/${b.slug}`
            const bOpen = open.has(k)
            return (
              <li key={k}>
                <div className="cmp-row l2">
                  <Link to={articleHref(k)} onClick={onNavigate} className="lbl">{b.title}</Link>
                  <button className="tog" aria-expanded={bOpen} aria-label={`${bOpen ? 'Collapse' : 'Expand'} ${b.title}`} onClick={() => toggle(k)}><i /></button>
                </div>
                {bOpen && (
                  <ul className="cmp-l3">
                    {b.articles.map((a) => {
                      const p = `${k}/${a.slug}`
                      return (
                        <li key={p}>
                          {/* active from the route's normalised path, so the prerendered /x and the browser's /x/ agree */}
                          <Link to={articleHref(p)} onClick={onNavigate} aria-current={p === current ? 'page' : undefined} className={`art${p === current ? ' active' : ''}${hasArticle(p) ? '' : ' soon'}`}>
                            {a.title}
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </li>
  )
  }

  return (
    <nav className="cmp-nav" aria-label="Compendium contents">
      <Search onNavigate={onNavigate} />
      <ul className="cmp-l1">{ham.map(renderSection)}</ul>
      <div className="cmp-sep" role="group" aria-label="Separate from amateur radio">
        <p className="cmp-sep-title">Beyond ham radio</p>
        <p className="cmp-sep-note">Separate services with their own rules, close enough to be worth explaining.</p>
        <ul className="cmp-l1">{alternates.map(renderSection)}</ul>
      </div>
    </nav>
  )
}
