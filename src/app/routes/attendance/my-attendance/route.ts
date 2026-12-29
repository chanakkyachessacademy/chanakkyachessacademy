import { getPayload } from "payload"
import config from "@payload-config"
import { getCurrentUser } from "@/lib/auth"
import { NextResponse } from "next/server"
import { getPortal } from '@/lib/portal'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    const owner = req.headers.get('X-Portal-Owner')
    if (owner && owner !== user.id) return Response.json({ error: 'Your signed-in account changed.' }, { status: 403 })
    const portal = getPortal(user)
    if (!portal) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { searchParams } = new URL(req.url)
    const targetStudentId = searchParams.get('studentId') || user.id

    // Check if viewing someone else
    if (targetStudentId !== user.id && portal === 'student') {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const payload = await getPayload({ config })

    const coachView = targetStudentId !== user.id && portal === 'coach'
    const assigned = coachView ? (await payload.find({
      collection:'batches', user, overrideAccess:false, depth:0, pagination:false, select:{name:true},
      where:{coaches:{equals:user.id},students:{equals:targetStudentId}},
    })).docs.map(batch=>batch.id) : []
    if (coachView && !assigned.length) return NextResponse.json({error:'Forbidden'},{status:403})
    const { docs: rows } = await payload.find({
      collection: 'attendance-records',
      where: {
        student: { equals: targetStudentId },
        ...(coachView ? {batch:{in:assigned}} : {}),
      },
      depth: 2, // populate session and batch
      sort: '-sessionDate',
      limit: 100,
    })

    const records = rows.map(({id,student,status,remarks,sessionDate,session,batch})=>({
      id, student: typeof student === 'string' ? student : student.id, status, remarks, sessionDate,
      session: typeof session === 'object' && session ? {id:session.id,topic:session.topic} : session,
      batch: typeof batch === 'object' && batch ? {id:batch.id,name:batch.name} : batch,
    }))
    // Calculate analytics
    const totalSessions = records.length
    const presentCount = records.filter(r => r.status === 'present').length
    const lateCount = records.filter(r => r.status === 'late').length
    const absentCount = records.filter(r => r.status === 'absent').length
    const excusedCount = records.filter(r => r.status === 'excused').length

    const attendedCount = presentCount + lateCount
    const attendanceRate = totalSessions > 0 ? Math.round((attendedCount / totalSessions) * 100) : 100

    // Calculate current streak
    let currentStreak = 0
    for (const r of records) {
      if (r.status === 'present' || r.status === 'late') {
        currentStreak++
      } else {
        break
      }
    }

    return NextResponse.json({
      records,
      stats: {
        totalSessions,
        presentCount,
        lateCount,
        absentCount,
        excusedCount,
        attendedCount,
        attendanceRate,
        currentStreak,
      },
      user: {
        id: user.id,
        name: (user as any).name || (user as any).email,
        email: user.email,
        isCoachOrAdmin: portal === 'coach' || portal === 'admin',
      },
    })
  } catch (error: any) {
    console.error("Error in /routes/attendance/my-attendance:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
