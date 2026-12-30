import {PracticeHistory} from '@/components/PracticeHistory'
import { ClassReports } from '@/components/classrooms/class-reports'
import { familyScores } from '@/lib/openings/actions'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import { linkedStudents } from '@/lib/academy/guardians'
import { requirePortalUser } from '@/lib/auth/portal-access'
import { academyBranding } from '@/lib/academy/branding'
import { PortalPageHeader } from '@/components/portal/portal-ui'
import { GuardianReportsClient, type GuardianStudentSummary } from './guardian-reports-client'

export const metadata = { title: 'Guardian Progress Reports' }

export default async function GuardianPage() {
  const guardian = await requirePortalUser('student', '/dashboard/guardian')
  const payload = await getPayload({ config })
  const { name: academyName } = await academyBranding()

  const students = await linkedStudents(guardian.id)
  if (!students.length) notFound()

  const summaries: GuardianStudentSummary[] = await Promise.all(
    students.map(async (student) => {
      const own = { student: { equals: student.id } }
      const [sessions, attended, solved, rating, completed, quiz, reports] = await Promise.all([
        payload.count({ collection: 'attendance-records', where: own }),
        payload.count({
          collection: 'attendance-records',
          where: { ...own, status: { in: ['present', 'late'] } },
        }),
        payload.count({
          collection: 'puzzle-attempts',
          where: { user: { equals: student.id }, solved: { equals: true } },
        }),
        payload.find({
          collection: 'puzzle-attempts',
          where: { user: { equals: student.id }, ratingAfter: { exists: true, not_equals: null } },
          select: { ratingAfter: true, createdAt: true },
          depth: 0,
          sort: '-createdAt',
          limit: 20,
        }),
        payload.count({
          collection: 'homework',
          where: { ...own, status: { equals: 'reviewed' } },
        }),
        payload.count({ collection: 'quiz-attempts', where: own }),
        payload.find({
          collection: 'guardian-reports',
          depth: 0,
          limit: 12,
          sort: '-month',
          where: own,
          select: {
            month: true,
            classesAttended: true,
            puzzlesSolved: true,
            quizzesCompleted: true,
            puzzleRating: true,
          },
        }),
      ])
      const trend = new Map<string, number>()
      const dayFormat = new Intl.DateTimeFormat('en-IN', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'Asia/Kolkata',
      })
      for (const { createdAt, ratingAfter } of rating.docs) {
        const day = dayFormat.format(new Date(createdAt))
        if (!trend.has(day) && ratingAfter != null) trend.set(day, ratingAfter)
        if (trend.size === 6) break
      }

      return {
        id: student.id,
        name: student.name || 'Student',
        trend: [...trend],
        note: student.guardianReportNote,
        reports: reports.docs,
        metrics: {
          classesAttended: `${attended.totalDocs} / ${sessions.totalDocs}`,
          puzzlesSolved: solved.totalDocs,
          puzzleRating: rating.docs[0]?.ratingAfter ?? 'Unrated',
          homeworkReviewed: completed.totalDocs,
          quizzesCompleted: quiz.totalDocs,
        },
      }
    }),
  )

  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="Guardian progress reports"
        description={`${academyName} · Progress overview for linked students`}
      />
      {students.map(student=><PracticeHistory key={student.id} childId={student.id}/>)}
      <GuardianReportsClient summaries={summaries} />
      {(await familyScores()).filter(s=>s.completed).map(s=><section key={s.id} className="rounded-xl border bg-card p-4">
        <h2 className="font-semibold">{s.name} · Opening academy</h2>
        <p>{s.completed} chapters completed · {Math.round(100*s.correct/s.attempts)}% latest accuracy</p>
      </section>)}
      <ClassReports family />
    </div>
  )
}
