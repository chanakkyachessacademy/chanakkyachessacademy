import { randomInt } from 'node:crypto'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { getCurrentUser } from '@/lib/auth'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'
import { seedLiveGameInPostgres } from '@/lib/supabase/live-store'
import { isSupabasePostgresConfigured } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

function generateRoomId(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789'
  let code = ''
  for (let i = 0; i < 12; i++) {
    code += chars[randomInt(chars.length)]
  }
  return `spar-${code}`
}

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req)
    const limit = checkRateLimit(`room_${ip}`, { maxRequests: 15, windowMs: 60000 })

    if (!limit.success) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please wait a moment before creating more match rooms.' },
        { status: 429 },
      )
    }

    const body = await req.json().catch(() => ({}))
    const { timeControl = '10+0', hostColor = 'random', hostName } = body

    const user = await getCurrentUser()
    const payload = await getPayload({ config })

    // Parse time controls
    let initialTimeSeconds = 600
    let incrementSeconds = 0

    if (timeControl === 'casual') {
      initialTimeSeconds = 0
      incrementSeconds = 0
    } else if (timeControl.includes('+')) {
      const [mins, inc] = timeControl.split('+').map(Number)
      initialTimeSeconds = (mins || 10) * 60
      incrementSeconds = inc || 0
    } else {
      const mins = parseInt(timeControl, 10)
      if (!isNaN(mins)) initialTimeSeconds = mins * 60
    }

    // Determine assigned color for host
    let assignedHostColor: 'white' | 'black' = 'white'
    if (hostColor === 'black') {
      assignedHostColor = 'black'
    } else if (hostColor === 'random') {
      assignedHostColor = Math.random() < 0.5 ? 'white' : 'black'
    }

    const roomId = generateRoomId()
    const hostDisplayName =
      hostName ||
      user?.name ||
      user?.email?.split('@')[0] ||
      (assignedHostColor === 'white' ? 'White Player' : 'Black Player')

    const whiteName = assignedHostColor === 'white' ? hostDisplayName : 'Waiting for opponent...'
    const blackName = assignedHostColor === 'black' ? hostDisplayName : 'Waiting for opponent...'

    const guest = crypto.randomUUID()
    const game = await payload.create({
      collection: 'online-games',
      data: {
        roomId,
        timeControl,
        initialTimeSeconds,
        incrementSeconds,
        hostColor: assignedHostColor,
        whitePlayer: assignedHostColor === 'white' && user?.id ? user.id : undefined,
        whiteName,
        blackPlayer: assignedHostColor === 'black' && user?.id ? user.id : undefined,
        blackName,
        whiteTimeRemaining: initialTimeSeconds,
        blackTimeRemaining: initialTimeSeconds,
        turn: 'white',
        status: 'waiting',
        fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        pgn: '',
        signaling: {
          hostGuest: user ? null : guest,
          challengerAnswer: null,
          hostIceCandidates: [],
          challengerIceCandidates: [],
        },
      },
    })

    if (isSupabasePostgresConfigured()) {
      void seedLiveGameInPostgres(game)
    }

    const response = NextResponse.json({
      success: true,
      roomId: game.roomId,
      hostColor: assignedHostColor,
      timeControl,
      initialTimeSeconds,
      incrementSeconds,
    })
    if (!user) response.cookies.set(roomId, guest, { httpOnly: true, sameSite: 'lax', path: '/' })
    return response
  } catch (err) {
    console.error('Failed to create online game room:', err)
    return NextResponse.json({ error: 'Failed to create room' }, { status: 500 })
  }
}
