import { NextRequest, NextResponse } from 'next/server'
import { explainPositionAI } from '@/lib/ai/ai-service'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const { fen, orientation, context } = body

    if (!fen) {
      return NextResponse.json({ error: 'fen is required' }, { status: 400 })
    }

    const analysis = await explainPositionAI({
      fen: String(fen),
      orientation: orientation === 'black' ? 'black' : 'white',
      context: context ? String(context).slice(0, 500) : undefined,
    })

    return NextResponse.json({ analysis })
  } catch (error: any) {
    console.error('[AI Position Analysis API Error]:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to evaluate position' },
      { status: 500 },
    )
  }
}
