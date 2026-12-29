import { getPayload } from 'payload'
import config from '@payload-config'
import type { ClassReport } from '@/lib/live-lesson'
import { getCurrentUser } from '@/lib/auth'
import { linkedStudents } from '@/lib/academy/guardians'
import { ReviewPuzzle } from './review-puzzle'

export async function ClassReports({ family = false }: { family?: boolean }) {
  const user = await getCurrentUser()
  if (!user) return null
  const students = family ? await linkedStudents(user.id) : [user]
  const payload = await getPayload({ config })
  const reports = payload.db.collections.classrooms.db.db!.collection<ClassReport>('class_reports')
  // Only authenticated self or current guardian links. Prefix queries use the Mongo _id index.
  return (
    <>
      {await Promise.all(
        students.map(async (student) => {
          if (!/^[a-f0-9]{24}$/.test(student.id)) return null
          const docs = await reports
            .find({ _id: { $regex: '^' + student.id + ':' } })
            .sort({ joined: -1 })
            .limit(12)
            .toArray()
          if (!docs.length) return null
          return (
            <section
              key={student.id}
              className="my-4 rounded-xl border bg-card p-4 print:border-none"
            >
              <h2 className="font-semibold">Class recaps · {student.name}</h2>
              {docs.map((doc) => (
                <details key={doc._id} className="mt-3 border-t pt-2">
                  <summary className="cursor-pointer">
                    {doc.title} ·{' '}
                    {new Date(doc.joined).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST
                  </summary>
                  <p>
                    {doc.attempts} attempts · {doc.points / 10} correct · {doc.questions} questions
                  </p>
                  <p className="whitespace-pre-line break-words">{doc.note}</p>
                  {doc.review.map((item, i) => (
                    <ReviewPuzzle key={i} {...item} />
                  ))}
                </details>
              ))}
            </section>
          )
        }),
      )}
    </>
  )
}
