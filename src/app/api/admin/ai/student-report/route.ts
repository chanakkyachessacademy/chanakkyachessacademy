import { NextRequest, NextResponse } from 'next/server'
import { assertAdminOrCoach, logAdminAiOperation } from '@/lib/auth/admin-auth'
import { generateStudentProgressReportAI } from '@/lib/ai/ai-service'
import { createLocalReq, getPayload } from 'payload'
import configPromise from '@payload-config'
import { coachRoster } from '@/access/coach-roster'
import { getPortal } from '@/lib/portal'

export async function POST(req: NextRequest) {
  try {
    const adminUser = await assertAdminOrCoach(req.headers)
    const body = await req.json().catch(() => ({}))
    const { studentId, studentName, rating, strengths, weaknesses, coachNotes } = body

    let finalName = studentName || 'Student'
    const finalRating = rating
    let attendanceCount: number | undefined
    let solvedPuzzles: number | undefined

    // If studentId provided, securely fetch actual database statistics
    if (studentId) {
      if (typeof studentId !== 'string' || !/^[a-f0-9]{24}$/i.test(studentId)) {
        return NextResponse.json({ error: 'Choose a valid student.' }, { status: 400 })
      }
      const payload = await getPayload({ config: configPromise })
      const coach = getPortal(adminUser) === 'coach'
      const payloadReq = await createLocalReq({ user: adminUser }, payload)
      if (coach && !(await coachRoster(payloadReq)).includes(studentId)) {
        return NextResponse.json({ error: 'Student unavailable.' }, { status: 404 })
      }
      try {
        // Roster membership authorizes a coach to read this display name.
        const student = await payload.findByID({
          collection: 'users',
          id: studentId,
          depth: 0,
          select: { name: true },
          ...(coach ? { overrideAccess: true } : { overrideAccess: false, user: adminUser }),
        })
        if (student) {
          finalName = student.name || finalName
        }

        // Attendance stats
        const attRes = await payload.find({
          collection: 'attendance-records',
          where: {
            and: [
              { student: { equals: studentId } },
              { status: { equals: 'present' } },
            ],
          },
          overrideAccess: false,
          user: adminUser,
          limit: 0,
        })
        attendanceCount = attRes.totalDocs

        // Solved puzzles stats
        const puzRes = await payload.find({
          collection: 'puzzle-attempts',
          where: {
            and: [
              { user: { equals: studentId } },
              { solved: { equals: true } },
            ],
          },
          overrideAccess: false,
          user: adminUser,
          limit: 0,
        })
        solvedPuzzles = puzRes.totalDocs
      } catch (dbErr) {
        console.warn('[Student Report DB fetch warning]:', dbErr)
      }
    }

    const { text: draft, provider, model } = await generateStudentProgressReportAI({
      studentName: finalName,
      rating: finalRating,
      attendanceCount,
      solvedPuzzles,
      strengths,
      weaknesses,
      coachNotes,
    })
    const studentProgress = [
      `Student progress report for ${finalName}`,
      attendanceCount === undefined ? null : `Classes attended: ${attendanceCount}`,
      solvedPuzzles === undefined ? null : `Puzzles solved: ${solvedPuzzles}`,
    ].filter(Boolean).join('\n')
    const report = studentId ? `${studentProgress}\n\n${draft}` : draft

    const ip = req.headers.get('x-forwarded-for') || '127.0.0.1'
    await logAdminAiOperation({
      userId: adminUser.id,
      toolName: 'generate_student_report',
      details: { provider, model, studentName: finalName, studentId },
      ip,
    })

    return NextResponse.json({
      success: true,
      report,
      studentName: finalName,
      attendanceCount,
      solvedPuzzles,
    })
  } catch (error: any) {
    const status = error.status || 500
    return NextResponse.json(
      { error: error.message || 'Failed to generate progress report.' },
      { status },
    )
  }
}
