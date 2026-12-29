import { studentSummary } from '@/lib/student-summary'
import { getPayload } from "payload"
import config from "@payload-config"
import { getCurrentUser } from "@/lib/auth"
import { NextResponse } from "next/server"

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const owner = request.headers.get('X-Portal-Owner')
    if (owner && owner !== user.id) return Response.json({ error: 'Your signed-in account changed.' }, { status: 403 })
    const payload = await getPayload({ config })
    const isCoachOrAdmin = Boolean(
      user.roles?.includes('admin') || user.roles?.includes('coach')
    )

    const query: any = {
      isActive: { equals: true },
    }

    // If regular student, only show batches they are enrolled in
    if (!isCoachOrAdmin) {
      query.students = { equals: user.id }
    } else if (!user.roles?.includes('admin')) {
      query.coaches = { equals: user.id }
    }

    const { docs: batches } = await payload.find({
      collection: 'batches',
      where: query, user, overrideAccess: false,
      depth: 0, pagination: false,
      sort: 'name',
    })

    if (!isCoachOrAdmin) {
      return NextResponse.json({ batches: batches.map(({ students, ...batch }) => batch), isCoachOrAdmin })
    }
    // The batch query above scopes this roster to the authenticated coach. Student
    // accounts otherwise allow only self reads. Expose only the roster fields.
    const idOf = (student: string | { id: string }) => typeof student === 'string' ? student : student.id
    const ids = [...new Set(batches.flatMap(batch => (batch.students || []).map(idOf)))]
    const students = ids.length ? (await payload.find({
      collection: 'users', where: { id: { in: ids } }, select: { name: true, email: true, chessProfile: true },
      depth: 0, pagination: false,
    })).docs : []
    const roster = new Map(students.map(({ id, name, email, chessProfile }) => [id, { id, name, email, summary: studentSummary(chessProfile) }]))
    const history = ids.length ? (await payload.find({
      collection:'attendance-records', depth:0, pagination:false, select:{batch:true,student:true,status:true},
      where:{batch:{in:batches.map(batch=>batch.id)},student:{in:ids},sessionDate:{less_than:new Date().toISOString()}},
    })).docs : []
    const stats = new Map<string, {attended:number; total:number}>()
    for (const record of history) {
      if (!record.batch) continue
      const key = idOf(record.batch) + '/' + idOf(record.student)
      const totals = stats.get(key) || {attended:0, total:0}
      totals.total++
      if (record.status === 'present' || record.status === 'late') totals.attended++
      stats.set(key, totals)
    }
    return NextResponse.json({isCoachOrAdmin, queueAvailable: (payload.db as { transactionOptions?: unknown }).transactionOptions !== false, batches:batches.map(batch=>({
      ...batch, students:(batch.students || []).flatMap(student=>{
        const id = idOf(student)
        const person = roster.get(id)
        return person ? [{...person, attendance:stats.get(batch.id+'/'+id) || {attended:0,total:0}}] : []
      }),
    }))})

  } catch (error: any) {
    console.error("Error in /routes/attendance/batches:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
