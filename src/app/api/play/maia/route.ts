import { Chess } from 'chess.js'
import { getCurrentUser } from '@/lib/auth'
import { maiaMove, maiaPaths } from '@/lib/chess/maia'
import { checkRateLimit } from '@/lib/rate-limit'

export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!user) return Response.json({ error: 'Sign in to play Maia.' }, { status: 401 })
  if (!maiaPaths()) return Response.json({ error: 'Maia is unavailable.' }, { status: 503 })
  if (!checkRateLimit(`maia:${user.id}`, { maxRequests: 30, windowMs: 60_000 }).success) {
    return Response.json({ error: 'Maia is busy. Try again shortly.' }, { status: 429 })
  }
  const { moves } = await request.json().catch(() => ({}))
  if (!Array.isArray(moves) || moves.length > 400 ||
      !moves.every((move) => typeof move === 'string' && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move))) {
    return Response.json({ error: 'Invalid position history.' }, { status: 400 })
  }
  const board = new Chess()
  try { for (const move of moves) board.move(move) } catch {
    return Response.json({ error: 'Invalid position history.' }, { status: 400 })
  }
  if (board.isGameOver()) return Response.json({ error: 'This game has ended.' }, { status: 400 })
  try {
    return Response.json({ move: await maiaMove(board, request.signal) })
  } catch {
    return Response.json({ error: 'Maia could not complete its move.' }, { status: 503 })
  }
}
