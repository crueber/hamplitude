import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useRouteParams } from '@/lib/useRouteParams'
import { POOLS, getGroup, isLicense } from '@/data'
import { getGroupContent } from '@/content'
import { groupSession, reviewSession } from '@/lib/sessions'
import { Quiz } from '@/components/Quiz'
import { ExamRunner } from '@/components/ExamRunner'
import { useMounted } from '@/lib/useMounted'
import { ExamAbout, PracticeAbout, ReviewAbout, ToolPage } from '@/pages/ToolAbout'
import { classHref, lessonHref } from '@/lib/href'

export function GroupPractice() {
  const { license, group } = useRouteParams()
  const [run, setRun] = useState(0)
  const mounted = useMounted()
  const info = group ? getGroup(group) : undefined
  if (!isLicense(license) || !info || info.license !== license) return <Navigate to="/" replace />
  const title = getGroupContent(group!)?.title ?? group!
  return (
    <ToolPage mounted={mounted} license={license} title={`Practice ${group}: ${title}`} about={`About practicing ${group}`}
      tool={<GroupQuiz key={`${group}:${run}`} license={license} group={group!} title={title} onRestart={() => setRun((n) => n + 1)} />}>
      <PracticeAbout license={license} group={group!} />
    </ToolPage>
  )
}

function GroupQuiz({ license, group, title, onRestart }: { license: 'technician' | 'general' | 'extra'; group: string; title: string; onRestart: () => void }) {
  const [qs] = useState(() => groupSession(group))
  return <Quiz license={license} questions={qs} backTo={lessonHref(license, group)} backLabel="Back to lesson" title={`${group} · ${title}`} onRestart={onRestart} extraAction={{ to: classHref(license), label: 'All lessons' }} />
}

export function Review() {
  const { license } = useRouteParams()
  const [run, setRun] = useState(0)
  const mounted = useMounted()
  if (!isLicense(license)) return <Navigate to="/" replace />
  return (
    <ToolPage mounted={mounted} license={license} title={`${POOLS[license].name} smart practice`} about="About smart practice"
      tool={<ReviewQuiz key={`${license}:${run}`} license={license} onRestart={() => setRun((n) => n + 1)} />}>
      <ReviewAbout license={license} />
    </ToolPage>
  )
}

function ReviewQuiz({ license, onRestart }: { license: 'technician' | 'general' | 'extra'; onRestart: () => void }) {
  const [qs] = useState(() => reviewSession(license))
  return <Quiz license={license} questions={qs} backTo={classHref(license)} backLabel="All lessons" title="Daily review" onRestart={onRestart} />
}

export function ExamPage() {
  const { license } = useRouteParams()
  const mounted = useMounted()
  if (!isLicense(license)) return <Navigate to="/" replace />
  return (
    <ToolPage mounted={mounted} license={license} title={`${POOLS[license].name} practice exam`} about="About this practice exam"
      tool={<ExamRunner key={license} license={license} />}>
      <ExamAbout license={license} />
    </ToolPage>
  )
}
