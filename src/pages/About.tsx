import { Link } from 'react-router-dom'
import { SITE_DESCRIPTION } from '@/lib/seo'
import { AUTHOR_CALLSIGN, AUTHOR_NAME, AUTHOR_PROFILES, KEYDOWN_LABS_URL, SITE_PROFILES, type Profile } from '@/lib/author'
import { ContactEmail } from '@/components/ContactEmail'

const REPO = 'https://github.com/crueber/hamplitude'
const PHOTO = `${import.meta.env.BASE_URL}people/n0zsy.jpg`

function Profiles({ items, label }: { items: Profile[]; label: string }) {
  return (
    <ul className="abt-links" aria-label={label}>
      {items.map((p) => (
        <li key={p.url}>
          <a href={p.url} target="_blank" rel="noopener noreferrer">{p.label}</a>
          {p.handle && <code>{p.handle}</code>}
        </li>
      ))}
    </ul>
  )
}

export function About() {
  return (
    <div className="wrap abt">
      <header className="abt-head">
        <div className="eyebrow">About</div>
        <h1>Who makes Hamplitude, and why</h1>
        <p className="lead">{SITE_DESCRIPTION}</p>
        <p className="abt-intro">Hamplitude is a free amateur radio study site, made by {AUTHOR_NAME} ({AUTHOR_CALLSIGN}).</p>
      </header>

      <section aria-labelledby="abt-who">
        <h2 id="abt-who" className="abt-h2">Who I am</h2>
        <div className="abt-who">
          <img className="abt-photo" src={PHOTO} alt={`${AUTHOR_NAME}, ${AUTHOR_CALLSIGN}`} width={72} height={72} loading="lazy" decoding="async" />
          <p>
            I'm {AUTHOR_NAME}, call sign <strong>{AUTHOR_CALLSIGN}</strong>. I hold a General class license. I was first licensed at
            age 9 with a Novice license, back when those existed.
          </p>
        </div>
      </section>

      <section aria-labelledby="abt-why">
        <h2 id="abt-why" className="abt-h2">Why I built it</h2>
        <p>
          I'm a visual learner. Non-fiction that is mostly words is hard for me to stay with, and a huge pool of multiple-choice
          questions is about as words-only as it gets. That frustrated me, most of all while I was studying for my Extra.
        </p>
        <p>
          Eventually I got tired of learning the question pools and dug into the ideas behind them instead. That became the{' '}
          <Link to="/compendium">Compendium</Link>: short, visual articles about how radio works. It is for learning about ham
          radio, not for learning how to answer multiple-choice tests.
        </p>
      </section>

      <section aria-labelledby="abt-free">
        <h2 id="abt-free" className="abt-h2">Free and independent</h2>
        <p>
          Hamplitude is free. There is no account and no paywall, and your study progress is saved only in your browser. If it
          helps you, you can chip in on Ko-fi or GitHub Sponsors, but you never have to.
        </p>
        <p>
          <strong>Hamplitude is not affiliated with the FCC, the ARRL, the NCVEC, or any VEC.</strong> For the pool in effect on
          your exam date, check <a href="https://www.ncvec.org" target="_blank" rel="noreferrer">ncvec.org</a>.
        </p>
      </section>

      <section aria-labelledby="abt-how">
        <h2 id="abt-how" className="abt-h2">How lessons and articles are made</h2>
        <p>
          Every exam question comes unaltered from the official question pools for the FCC amateur license exams, which the NCVEC
          Question Pool Committee publishes in the public domain. The pools are parsed straight from the committee's PDFs, and the
          answer keys are never edited.
        </p>
        <p>
          Each lesson covers one syllabus group, such as T5D, and every question in that group belongs to one of the lesson's
          concept cards, with a short note on why the right answer is right. Compendium articles go past the exam, and most link back
          to the syllabus groups they touch. The explanations and diagrams are original. I build Hamplitude with AI assistance,
          and I review what goes on the site.
        </p>
      </section>

      <section aria-labelledby="abt-standards">
        <h2 id="abt-standards" className="abt-h2">Editorial standards</h2>
        <ul className="abt-list">
          <li>
            <strong>Checked before every deploy.</strong> The site will not publish unless its validators pass. They require an
            explanation for every pool question, and reject explanations that point at an answer letter, since the choices are
            shuffled. Articles must stay within a length limit and link only to articles that exist.
          </li>
          <li>
            <strong>Primary sources for rules.</strong> Articles about regulations, or about services outside ham radio, cite the
            rule text or the project's own documentation, and those links are checked with a script.
          </li>
          <li>
            <strong>When the pools change.</strong> Each pool is used for four years, and the three are replaced on a rolling
            schedule. A new pool is parsed the same way, and the validator then flags every question that no lesson covers yet.
            The home page shows the dates of each pool the site teaches.
          </li>
          <li>
            <strong>Corrections.</strong> Found a mistake? <a href={`${REPO}/issues`} target="_blank" rel="noreferrer">Report it on
            GitHub Issues</a> or <ContactEmail label="Email me" />. The <a href={REPO} target="_blank" rel="noreferrer">source
            code</a> is open.
          </li>
        </ul>
      </section>

      <section aria-labelledby="abt-keydown">
        <h2 id="abt-keydown" className="abt-h2">Keydown Labs</h2>
        <p>
          Keydown Labs is the name I'm working on launching Hamplitude under, so Hamplitude may move there soon. It is on{' '}
          <a href={KEYDOWN_LABS_URL} target="_blank" rel="noopener noreferrer">GitHub</a>.
        </p>
      </section>

      <section aria-labelledby="abt-find">
        <h2 id="abt-find" className="abt-h2">Where to find us</h2>
        <div className="abt-profiles">
          <div>
            <h3 className="abt-h3">{AUTHOR_NAME}</h3>
            <Profiles items={AUTHOR_PROFILES} label={`${AUTHOR_NAME}'s profiles`} />
          </div>
          <div>
            <h3 className="abt-h3">Hamplitude</h3>
            <Profiles items={SITE_PROFILES} label="Hamplitude's accounts" />
          </div>
        </div>
      </section>

      <p className="abt-sign-off">73, <span>Chris, {AUTHOR_CALLSIGN}</span></p>
      <p className="abt-back"><Link to="/acknowledgements">Acknowledgements</Link> · <Link to="/">← Back to Hamplitude</Link></p>
    </div>
  )
}
