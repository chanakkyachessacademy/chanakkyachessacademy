import { NextRequest, NextResponse } from 'next/server'
import { assertAdminOrCoach, logAdminAiOperation } from '@/lib/auth/admin-auth'
import { draftAnnouncementAI } from '@/lib/ai/ai-service'

export async function POST(req: NextRequest) {
  try {
    const adminUser = await assertAdminOrCoach(req.headers)
    const body = await req.json().catch(() => ({}))
    const { type, title, details, date, audience } = body

    if (!title) {
      return NextResponse.json(
        { error: 'Field "title" is required.' },
        { status: 400 },
      )
    }

    const {text: announcement, provider, model} = await draftAnnouncementAI({
      type: type || 'tournament',
      title: String(title).slice(0, 150),
      details: details ? String(details).slice(0, 500) : undefined,
      date: date ? String(date).slice(0, 100) : undefined,
      audience: audience ? String(audience).slice(0, 100) : undefined,
    })

    const ip = req.headers.get('x-forwarded-for') || '127.0.0.1'
    await logAdminAiOperation({
      userId: adminUser.id,
      toolName: 'draft_announcement',
      details: { provider, model, type, title },
      ip,
    })

    return NextResponse.json({
      success: true,
      announcement,
    })
  } catch (error: any) {
    const status = error.status || 500
    return NextResponse.json(
      { error: error.message || 'Failed to draft announcement.' },
      { status },
    )
  }
}
