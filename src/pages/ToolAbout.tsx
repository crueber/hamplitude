/**
 * Static, crawlable intros for the app routes (practice exam, smart practice, group practice). They are prerendered
 * as the page body, and after the tool starts in the browser they stay below it under a collapsed "About" heading,
 * so crawlers, no-JS readers and people using the tool all get the same words.
 */
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { POOLS, allGroups, getGroup, type LicenseId } from '@/data'
import { getGroupContent } from '@/content'
import { longDate } from '@/lib/longDate'
import { browseHref, classHref, examHref, lessonHref, reviewHref } from '@/lib/href'

const titleCase = (s: string) => s.toLowerCase().replace(/(^|\s|-|\/)([a-z])/g, (_, a, b) => a + b.toUpperCase()).replace(/\bAnd\b/g, 'and').replace(/\bRf\b/g, 'RF')

interface Props { mounted: boolean; license: LicenseId; title: string; about: string; tool: ReactNode; children: ReactNode }

/** Before the tool starts: the intro is the page. After: the tool, with the intro folded away underneath. */
export function ToolPage({ mounted, license, title, about, tool, children }: Props) {
  if (!mounted) {
    return (
      <div className="wrap tool-intro" data-license={license} style={{ maxWidth: 760, paddingBottom: 40 }}>
        <div className="page-head"><h1>{title}</h1></div>
        {children}
        <p className="meta" style={{ color: 'var(--muted)' }}>This tool runs in your browser and starts as soon as the page has loaded (it needs JavaScript).</p>
      </div>
    )
  }
  return (
    <>
      {tool}
      <div className="wrap" data-license={license} style={{ maxWidth: 760, paddingBottom: 40 }}>
        <details className="panel tool-about">
          <summary style={{ cursor: 'pointer', fontWeight: 650 }}>{about}</summary>
          {children}
        </details>
      </div>
    </>
  )
}

export function ExamAbout({ license }: { license: LicenseId }) {
  const pool = POOLS[license]
  const groups = allGroups(license).length
  return (
    <>
      <p>
        A full-length {pool.name} practice exam: {pool.exam.questions} questions, drawn the way the real exam is drawn, one from
        each of the {groups} question groups in the {pool.questions.length}-question pool (valid {longDate(pool.valid.from)} to {longDate(pool.valid.to)}).
        You need {pool.exam.toPass} correct to pass, the same pass line as the real exam. Every attempt draws a new set.
      </p>
      <p>
        A timer runs while you work. Flag a question to come back to it, jump to any question from the number strip, and submit when
        you are ready. Your score comes with a breakdown by subelement, and every question you missed is listed with the correct
        answer, its explanation and a link to its lesson. Missed questions also come back in <Link to={reviewHref(license)}>smart practice</Link>.
      </p>
      <h2 style={{ fontSize: 20, margin: '24px 0 8px' }}>What the {pool.name} exam covers</h2>
      <p>One question per group means each subelement is worth exactly as many questions as it has groups:</p>
      <ul>
        {pool.subelements.map((s) => (
          <li key={s.id}><strong>{s.id}</strong> {titleCase(s.title)}: {s.groups.length} {s.groups.length === 1 ? 'question' : 'questions'}</li>
        ))}
      </ul>
      <h2 style={{ fontSize: 20, margin: '24px 0 8px' }}>How to get the most from it</h2>
      <ul>
        <li>Take one before you study to see where you stand. The subelement breakdown shows which lessons to read first.</li>
        <li>After each attempt, read the explanation for every miss and open its lesson, so you fix the idea rather than the one question.</li>
        <li>
          Don't rely on repeating exams alone. Each one shows {pool.exam.questions} of the {pool.questions.length} questions, about one
          in {Math.round(pool.questions.length / pool.exam.questions)}, so the lessons and group practice are what cover the whole pool.
        </li>
      </ul>
      <p>
        New to the material? Start with the <Link to={classHref(license)}>{pool.name} lessons</Link>, or{' '}
        <Link to={browseHref(license)}>browse all {pool.questions.length} questions</Link> with their answers. Progress is saved only in this browser; there is no sign-up.
      </p>
    </>
  )
}

export function ReviewAbout({ license }: { license: LicenseId }) {
  const pool = POOLS[license]
  return (
    <>
      <p>
        Smart practice is a short session of 15 {pool.name} questions picked for you. Questions you are due to see again come first,
        scheduled by spaced repetition from your earlier answers. The rest are questions you have not seen yet, favoring groups whose
        lessons you have already read.
      </p>
      <p>
        A question you miss comes back a few questions later in the same session. Your first answer to each question updates its
        schedule, so a session a day keeps the whole {pool.questions.length}-question pool fresh. Progress is saved only in this browser.
      </p>
      <p>
        Prefer a full run? Take the <Link to={examHref(license)}>{pool.name} practice exam</Link>, or go back to the{' '}
        <Link to={classHref(license)}>{pool.name} lessons</Link>.
      </p>
    </>
  )
}

export function PracticeAbout({ license, group }: { license: LicenseId; group: string }) {
  const pool = POOLS[license]
  const info = getGroup(group)
  const title = getGroupContent(group)?.title
  const n = info?.group.questions.length ?? 0
  return (
    <>
      <p>
        Practice all {n} questions in group {group}{title ? ` (${title})` : ''} of the {pool.name} pool. Questions you are still
        learning come first, then ones you have not seen, then the ones you have mastered, with ties shuffled.
      </p>
      <p>
        Every answer shows the explanation straight away. A question you miss comes back a few questions later, and your first
        answer to each one feeds spaced repetition, so it returns in <Link to={reviewHref(license)}>smart practice</Link> when it is due.
      </p>
      <p>
        Haven't read it yet? <Link to={lessonHref(license, group)}>Read the {group} lesson</Link> first; it explains the ideas behind every one of these questions.
      </p>
    </>
  )
}
