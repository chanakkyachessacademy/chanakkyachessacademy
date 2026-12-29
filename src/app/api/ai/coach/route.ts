import { NextRequest, NextResponse } from 'next/server'
import { chatWithCoachAI, AIMessage } from '@/lib/ai/ai-service'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const messages: AIMessage[] = body.messages || []

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: 'Messages array is required' }, { status: 400 })
    }

    // Keep only the last 4 messages with tight character caps for small input tokens
    const recentMessages = messages.slice(-4).map((m) => {
      const role = m.role === 'assistant' ? ('assistant' as const) : ('user' as const)
      const limit = role === 'user' ? 600 : 400
      return {
        role,
        content: String(m.content || '').slice(0, limit),
      }
    })

    const reply = await chatWithCoachAI({
      messages: recentMessages,
    })

    return NextResponse.json({ reply })
  } catch (error: any) {
    console.error('[AI Coach API Error]:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to communicate with AI Coach' },
      { status: 500 },
    )
  }
}
