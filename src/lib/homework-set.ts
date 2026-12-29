import { Chess } from 'chess.js'
import { APIError, type Payload, type PayloadRequest } from 'payload'
import type { Homework } from '@/payload-types'
import { optionalHomeworkFen, requiredHomeworkText } from '@/collections/Homework'

function replay(fen: string, line: string) {
  const board = new Chess(fen)
  const moves = line
    .split(/\s+/)
    .map((move) => board.move(move).san)
    .join(' ')
  return { moves, mate: board.isCheckmate() }
}

export function parsePuzzles(form: FormData, stockfish: boolean) {
  const entries = form.getAll('puzzleFen')
  if (!entries.length) return
  if (entries.length < 2 || entries.length > 50)
    throw new APIError('Choose between 2 and 50 puzzles.', 400)
  const lines = form.getAll('puzzleLine')
  if (stockfish && form.get('approveSet') !== 'on')
    throw new APIError('Review and approve the puzzle solutions.', 400)
  return entries.map((entry, i) => {
    const fen = optionalHomeworkFen(entry)
    if (!fen || new Chess(fen).isGameOver())
      throw new APIError('Enter a playable position for puzzle ' + (i + 1) + '.', 400)
    const line = String(lines[i] ?? '').trim()
    if (!line && !stockfish) return { fen }
    try {
      const solution = replay(fen, requiredHomeworkText(line, 500)).moves
      return { fen, solution }
    } catch {
      throw new APIError('Check the solution for puzzle ' + (i + 1) + '.', 400)
    }
  })
}

export async function answerPuzzle(
  payload: Payload,
  req: PayloadRequest,
  item: Homework,
  form: FormData,
) {
  const set = item.puzzles
  if (!req.user || item.student !== req.user.id || !set?.length || !item.contentId)
    throw new APIError('Puzzle unavailable.', 403)
  const offset = item.puzzleAnswers?.length ?? 0
  const index = offset % set.length
  if (
    !['assigned', 'needs-revision'].includes(item.status) ||
    form.get('offset') !== String(offset)
  )
    throw new APIError('Progress changed. Reload to resume the current puzzle.', 409)
  const note = String(form.get('note') ?? '').trim()
  if (note.length > 1000) throw new APIError('Keep the explanation under 1,000 characters.', 400)
  let result: ReturnType<typeof replay>
  try {
    result = replay(set[index].fen, requiredHomeworkText(form.get('moves'), 500))
  } catch {
    throw new APIError('Play a legal move before continuing.', 400)
  }
  if (item.reviewMode === 'stockfish'||item.reviewMode==='lichess') {
    // The student owns this delivery. Read only its private answer key on the server.
    const content = await payload.findByID({
      collection: 'homework-content',
      id: item.contentId,
      req,
      overrideAccess: true,
      depth: 0,
    })
    const expected = content.puzzles?.[index]?.solution
    if (!expected) throw new APIError('Ask your coach to check this puzzle.', 409)
    if (
      result.moves !== expected &&
      !(
        expected.endsWith('#') &&
        result.mate &&
        result.moves.split(' ').length <= expected.split(' ').length
      )
    ){
      if(offset<set.length && !expected.startsWith(result.moves+' ')){
        await payload.db.collections.homework.updateOne({_id:item.id,student:req.user.id,status:item.status,['puzzleAnswers.'+offset]:{$exists:false}},{$addToSet:{firstMisses:String(index)}},{timestamps:false})
      }
      throw new APIError(
        expected.startsWith(result.moves + ' ')
          ? 'Keep going. The line is not finished.'
          : 'Try a different line.',
        422,
      )
    }
  }
  const final = index === set.length - 1
  const answer = { moves: result.moves, note, answeredAt: new Date() }
  // A second tab or retry cannot append another answer at the same position.
  const saved = await payload.db.collections.homework.updateOne(
    {
      _id: item.id,
      student: req.user.id,
      status: item.status,
      ['puzzleAnswers.' + offset]: { $exists: false },
    },
    {
      $push: { puzzleAnswers: answer },
      $set: { updatedAt: answer.answeredAt, ...(final ? { status: 'submitted' } : {}) },
    },
  )
  if (!saved.modifiedCount) throw new APIError('Answer already saved. Reload to resume.', 409)
  return Response.json({ answer, final })
}
