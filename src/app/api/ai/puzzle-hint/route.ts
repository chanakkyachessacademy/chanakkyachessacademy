import { NextRequest, NextResponse } from 'next/server'
import { getAIPuzzleHint } from '@/lib/ai/ai-service'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const { fen, whoToMove, solutionPgn, hintsUsed = 0, title, difficulty } = body

    if (!fen || !solutionPgn) {
      return NextResponse.json({ error: 'fen and solutionPgn are required' }, { status: 400 })
    }

    const hint = await getAIPuzzleHint({
      fen: String(fen),
      whoToMove: whoToMove === 'black' ? 'black' : 'white',
      solutionPgn: String(solutionPgn),
      hintsUsed: Number(hintsUsed) || 0,
      title: title ? String(title) : undefined,
      difficulty: difficulty ? String(difficulty) : undefined,
    })

    return NextResponse.json({ hint })
  } catch (error: any) {
    console.error('[AI Puzzle Hint API Error]:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to generate tactical hint' },
      { status: 500 },
    )
  }
}
