'use server'

import { mateAlternative } from '@/lib/chess/lichess'
import { createHash } from 'node:crypto'
import { headers } from 'next/headers'
import { getPayload } from 'payload'
import config from '@payload-config'
import { getPortal } from '@/lib/portal'
import { puzzleSolutionMoves } from '@/lib/chess/puzzle-solution'

export async function savePuzzleSolve(puzzleId: string, moves: string[]) {
  if (typeof puzzleId !== 'string' || !/^[\da-f]{24}$/i.test(puzzleId) || !Array.isArray(moves)) return false

  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || getPortal(user) !== 'student') return true

  // Grading needs the staff-only solution. Never return it to the submitter.
  const puzzle = await payload.findByID({
    collection: 'daily-puzzles', id: puzzleId, overrideAccess: true, depth: 0, disableErrors: true,
    select: { fen: true, solutionPgn: true },
  })
  if (!puzzle) return false

  const solution = puzzleSolutionMoves(puzzle.solutionPgn)
  if (!solution.length || solution.length !== moves.length || (!solution.every((move, index) => move === moves[index]) && !mateAlternative(puzzle.fen, solution, moves))) {
    return false
  }

  const existing = await payload.count({
    collection: 'puzzle-attempts', user, overrideAccess: false,
    where: { user: { equals: user.id }, puzzle: { equals: puzzle.id }, solved: { equals: true } },
  })
  if (existing.totalDocs) return true

  // Use the student and puzzle IDs to make concurrent submissions idempotent.
  const id = createHash('sha256').update(`puzzle-solve/${user.id}/${puzzle.id}`).digest('hex').slice(0, 24)
  await payload.db.collections['puzzle-attempts'].updateOne({ _id: id }, {
    $setOnInsert: { user: user.id, puzzle: puzzle.id, solved: true, movesPlayed: JSON.stringify(moves) },
  }, { upsert: true })
  return true
}
