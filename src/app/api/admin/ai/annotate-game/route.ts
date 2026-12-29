import { NextRequest, NextResponse } from 'next/server'
import { assertAdminOrCoach, logAdminAiOperation } from '@/lib/auth/admin-auth'
import { annotateGameAI } from '@/lib/ai/ai-service'

export async function POST(req: NextRequest) {
  try {
    const adminUser = await assertAdminOrCoach(req.headers)
    const body = await req.json().catch(() => ({}))
    const { pgn, studentName, eventName, coachFocus } = body

    if (!pgn || typeof pgn !== 'string') {
      return NextResponse.json(
        { error: 'Field "pgn" is required.' },
        { status: 400 },
      )
    }

    // Safety length check (max 25,000 chars)
    if (pgn.length > 25000) {
      return NextResponse.json(
        { error: 'PGN is too long (maximum 25,000 characters).' },
        { status: 400 },
      )
    }

    const {text: annotation, provider, model} = await annotateGameAI({
      pgn: pgn.slice(0, 25000),
      studentName: studentName ? String(studentName).slice(0, 80) : undefined,
      eventName: eventName ? String(eventName).slice(0, 100) : undefined,
      coachFocus: coachFocus ? String(coachFocus).slice(0, 200) : undefined,
    })

    const ip = req.headers.get('x-forwarded-for') || '127.0.0.1'
    await logAdminAiOperation({
      userId: adminUser.id,
      toolName: 'annotate_game',
      details: { provider, model },
      ip,
    })

    return NextResponse.json({
      success: true,
      annotation,
    })
  } catch (error: any) {
    const status = error.status || 500
    return NextResponse.json(
      { error: error.message || 'Failed to annotate game.' },
      { status },
    )
  }
}
