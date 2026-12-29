import { NextRequest, NextResponse } from 'next/server'
import { assertAdminOrCoach, logAdminAiOperation } from '@/lib/auth/admin-auth'
import { generateCurriculumAI } from '@/lib/ai/ai-service'

export async function POST(req: NextRequest) {
  try {
    const adminUser = await assertAdminOrCoach(req.headers)
    const body = await req.json().catch(() => ({}))
    const { level, topic, weeks, targetRating, focus } = body

    if (typeof level !== 'string' || !level.trim() || typeof topic !== 'string' || !topic.trim()) {
      return NextResponse.json(
        { error: 'Fields "level" and "topic" are required.' },
        { status: 400 },
      )
    }

    const duration = Number(weeks ?? 4)
    if (!Number.isInteger(duration) || duration < 1 || duration > 16) {
      return NextResponse.json({ error: 'Choose a whole number of weeks from 1 to 16.' }, { status: 400 })
    }
    const {text: curriculum, provider, model} = await generateCurriculumAI({
      level: String(level).slice(0, 50),
      topic: String(topic).slice(0, 100),
      weeks: duration,
      targetRating: targetRating ? String(targetRating).slice(0, 50) : undefined,
      focus: focus ? String(focus).slice(0, 200) : undefined,
    })

    const ip = req.headers.get('x-forwarded-for') || '127.0.0.1'
    await logAdminAiOperation({
      userId: adminUser.id,
      toolName: 'generate_curriculum',
      details: { provider, model, weeks: duration },
      ip,
    })

    return NextResponse.json({
      success: true,
      curriculum,
      generatedBy: adminUser.name || adminUser.email,
    })
  } catch (error: any) {
    const status = error.status || 500
    return NextResponse.json(
      { error: error.message || 'Failed to generate curriculum.' },
      { status },
    )
  }
}
