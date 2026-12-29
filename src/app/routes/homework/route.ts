import { decodePuzzle } from '@/lib/chess/lichess'
import { createHash } from 'node:crypto'
import { optionalHomeworkFen, requiredHomeworkText } from '@/collections/Homework'
import { Chess } from 'chess.js'
import { createLocalReq } from 'payload'
import { coachRoster } from '@/access/coach-roster'
import { answerPuzzle, parsePuzzles } from '@/lib/homework-set'
import { updateHomework } from '@/lib/update-homework'
import config from '@payload-config'
import { APIError, getPayload } from 'payload'

export async function POST(request: Request) {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user) return Response.json({ error: 'Sign in required.' }, { status: 401 })

  try {
    const form = await request.formData()
    const value = (name: string) => String(form.get(name) ?? '')
    const options = { collection: 'homework' as const, user, overrideAccess: false, depth: 0 }
    const action = value('action')
    if (action === 'puzzle-examples') {
      if (!user.roles.includes('coach')) throw new APIError('Coach access required.', 403)
      return Response.json((await import('@/lib/mate-examples')).mateExamples)
    }
    if (action === 'answer-puzzle') {
      const req = await createLocalReq({ user }, payload)
      const item = await payload.findByID({ ...options, id: value('id'), req, disableErrors: true })
      if (!item) throw new APIError('Homework unavailable.', 403)
      return await answerPuzzle(payload, req, item, form)
    }
    if (action === 'check') {
      const item = await payload.findByID({ ...options, id: value('id'), disableErrors: true })
      if (!item?.fen || item.student !== user.id) return Response.json({}, { status: 403 })
      if (!['assigned', 'needs-revision'].includes(item.status))
        return Response.json({}, { status: 409 })
      const submitted = value('moves').trim()
      if (!submitted || submitted.length > 500) return Response.json({}, { status: 400 })
      const replay = new Chess(item.fen)
      let moves: string
      try {
        moves = submitted
          .split(/\s+/)
          .map((move) => replay.move(move).san)
          .join(' ')
      } catch {
        return Response.json({}, { status: 400 })
      }
      // Manual puzzles record legal attempts without consulting or revealing the answer.
      const manual = item.reviewMode === 'manual'
      // Read the private line only after checking ownership; never send it to the browser.
      const solution = manual
        ? undefined
        : (
            await payload.findByID({
              collection: 'homework',
              id: item.id,
              depth: 0,
              select: { solution: true, contentId: true },
            })
          ).solution
      // Keep a bounded server-side record separate from the editable explanation.
      const attempt = {
        moves,
        at: new Date().toISOString(),
        ...(solution ? { matched: solution === moves } : {}),
      }
      await payload.db.collections.homework.updateOne(
        { _id: item.id, student: user.id, status: item.status },
        { $push: { attempts: { $each: [attempt], $slice: -100 } } },
        { timestamps: false },
      )
      if (!solution) return Response.json({ graded: false })
      const board = new Chess(item.fen)
      const expected = solution.split(' ')
      expected.forEach((m) => board.move(m))
      return Response.json({
        graded: true,
        exact: solution === moves,
        prefix: solution.startsWith(moves + ' '),
        length: expected.length,
        mate: board.isCheckmate(),
      })
    }
    if (action === 'profile' || action === 'group' || action === 'assign') {
      const req = await createLocalReq({ user }, payload)
      const roster = new Set(await coachRoster(req))
      const students = [...new Set(form.getAll('student').map(String).filter(Boolean))]
      const removed =
        action === 'group' ? [...new Set(form.getAll('removeStudent').map(String))] : []
      if (
        !user.roles.includes('coach') ||
        (!students.length && !removed.length) ||
        removed.some((id) => !roster.has(id) || students.includes(id)) ||
        students.some((id) => !roster.has(id))
      )
        throw new APIError('Select students from your roster.', 403)
      const group = value('group').trim()
      if (group.length > 60) throw new APIError('Use a shorter group name.', 400)
      // Normalize legacy single values on write. Apply only the requested changes
      // so concurrent additions from another coach survive a profile save.
      const changeGroups = (add: string[], remove: string[] = []) => ({
        $setUnion: [
          {
            $setDifference: [
              {
                $cond: [
                  { $isArray: '$trainingGroup' },
                  '$trainingGroup',
                  { $cond: [{ $ifNull: ['$trainingGroup', false] }, ['$trainingGroup'], []] },
                ],
              },
              { $literal: remove },
            ],
          },
          { $literal: add },
        ],
      })
      // These private fields can only be changed for active roster members.
      if (action === 'group') {
        if (!group) throw new APIError('Enter a group name.', 400)
        if (removed.length)
          await payload.db.collections.users.updateMany({ _id: { $in: removed } }, [
            { $set: { trainingGroup: changeGroups([], [group]) } },
          ])
        if (students.length)
          await payload.db.collections.users.updateMany({ _id: { $in: students } }, [
            { $set: { trainingGroup: changeGroups([group]) } },
          ])
        return Response.json({ success: true })
      }
      if (action === 'profile') {
        if (['password','roles','email','hash','salt','sessions'].some(key => form.has(key)))
          throw new APIError('Account changes require an administrator.', 403)
        const studentName = value('studentName').trim()
        if (form.has('studentName') && (!studentName || studentName.length > 120))
          throw new APIError('Enter a student name of up to 120 characters.', 400)
        const original = form.getAll('originalGroup').map(String)
        const memberships = [...form.getAll('membership').map(String), group]
          .map((g) => g.trim())
          .filter(Boolean)
        if (memberships.some((g) => g.length > 60))
          throw new APIError('Use shorter group names.', 400)
        const birthDate = value('birthDate')
        const ageGroup = value('ageGroup').trim()
        const source = value('source').trim()
        const rating = value('rating')
        if (
          students.length !== 1 ||
          ageGroup.length > 30 ||
          source.length > 60 ||
          (!rating && value('unrated') !== 'on') ||
          (rating && (+rating < 1 || !source || !/^\d{1,4}$/.test(rating))) ||
          (birthDate &&
            (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate) ||
              new Date(birthDate).toJSON()?.slice(0, 10) !== birthDate ||
              Date.parse(birthDate) > Date.now()))
        )
          throw new APIError('Check the age group, birth date, rating and source.', 400)
        const result = await payload.db.collections.users.updateOne({
          _id: students[0], roles: { $in: ['user'], $nin: ['admin', 'coach'] },
        }, [
          {
            $set: {
              ...(studentName ? { name: { $literal: studentName } } : {}),
              updatedAt: '$$NOW',
              trainingGroup: changeGroups(
                memberships.filter((g) => !original.includes(g)),
                original.filter((g) => !memberships.includes(g)),
              ),
              chessProfile: {
                $literal: {
                  ageGroup: ageGroup || null,
                  birthDate: birthDate ? new Date(birthDate) : null,
                  rating: rating ? Number(rating) : null,
                  source,
                },
              },
            },
          },
        ])
        if (!result.matchedCount) throw new APIError('Student not found.', 403)
        return Response.json({ success: true })
      }
      const groups = form.getAll('selectedGroup').map(String)
      if (groups.length) {
        const members = await payload.find({
          collection: 'users',
          where: { id: { in: [...roster] }, trainingGroup: { in: groups } },
          select: { trainingGroup: true },
          pagination: false,
          depth: 0,
          req,
          overrideAccess: true,
        })
        const expected = new Set([
          ...members.docs.map((m) => m.id),
          ...form.getAll('direct').map(String),
        ])
        if (expected.size !== students.length || students.some((id) => !expected.has(id)))
          throw new APIError('Group changed. Refresh before sending.', 409)
      }
      const date = value('dueDate')
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || new Date(date).toJSON()?.slice(0, 10) !== date) {
        return Response.json({ error: 'Choose a valid due date.' }, { status: 400 })
      }
      const fen = optionalHomeworkFen(value('fen'))
      const title = requiredHomeworkText(value('title'), 120)
      const instructions = requiredHomeworkText(value('instructions'), 5000)
      const dueAt = new Date(date + 'T23:59:59.999+05:30')
      if (!(dueAt.getTime() > Date.now())) throw new APIError('Choose a future due date.', 400)
      const puzzles = parsePuzzles(form, value('stockfish') === 'on')
      if (form.get('setMode') === 'on' && !puzzles)
        throw new APIError('Add at least two positions.', 400)
      if (fen && puzzles) throw new APIError('Choose a single puzzle or a set.', 400)
      const hasBoard = Boolean(fen || puzzles)
      const stockfish = hasBoard && value('stockfish') === 'on'
      let solution = value('solution').trim()
      if (stockfish && !puzzles && !solution)
        throw new APIError('Enter and approve a solution first.', 400)
      if (solution) {
        if (!fen || value('approved') !== 'on' || solution.length > 500)
          throw new APIError('Approve a valid puzzle solution.', 400)
        try {
          const board = new Chess(fen)
          solution = solution
            .split(/\s+/)
            .map((move) => board.move(move).san)
            .join(' ')
        } catch {
          throw new APIError('Check the solution moves against the position.', 400)
        }
      }
      // Deterministic Mongo IDs make retries and sharing again with overlapping recipients safe.
      const key = (parts: unknown[]) =>
        createHash('sha256').update(JSON.stringify(parts)).digest('hex').slice(0, 24)
      if (value('plan')) {
        if (value('plan').length > 1800000) throw new APIError('Send a smaller batch.', 400)
        let sets
        try {
          const data: unknown = JSON.parse(value('plan'))
          if (!Array.isArray(data) || data.length !== students.length) throw Error()
          sets = students.map((student, i) => {
            const row = data[i]
            if (
              row.student !== student ||
              !Array.isArray(row.puzzles) ||
              !row.puzzles.length ||
              row.puzzles.length > 50 ||
              row.puzzles.length !== data[0].puzzles.length
            )
              throw Error()
            const puzzles = row.puzzles.map((raw: string[]) => {
              const p = decodePuzzle(raw)
              if (p.solution.length > 500) throw Error()
              return { fen: p.fen, solution: p.solution, lichessId: p.id, themes: p.themes }
            })
            if (
              new Set(puzzles.map((p: { lichessId: string }) => p.lichessId)).size !==
              puzzles.length
            )
              throw Error()
            return { student, puzzles, contentId: key([user.id, title, instructions, puzzles]) }
          })
        } catch {
          throw new APIError('Check the selected puzzles and recipients.', 400)
        }
        const now = new Date()
        const assignmentId = key([
          user.id,
          title,
          dueAt,
          sets.map((x) => [x.student, x.contentId]).sort(),
        ])
        const unique = [...new Map(sets.map((x) => [x.contentId, x])).values()]
        await payload.db.collections['homework-content'].bulkWrite(
          unique.map((x) => ({
            updateOne: {
              filter: { _id: x.contentId },
              update: {
                $setOnInsert: {
                  title,
                  instructions,
                  puzzles: x.puzzles,
                  createdAt: now,
                  updatedAt: now,
                },
              },
              upsert: true,
              timestamps: false,
            },
          })),
        )
        const result = await payload.db.collections.homework.bulkWrite(
          sets.map(({ student, contentId }) => ({
            updateOne: {
              filter: { _id: key([contentId, student, dueAt]) },
              update: {
                $setOnInsert: {
                  student,
                  coach: user.id,
                  dueAt,
                  contentId,
                  assignmentId,
                  reviewMode: 'lichess',
                  status: 'assigned',
                  createdAt: now,
                  updatedAt: now,
                },
              },
              upsert: true,
              timestamps: false,
            },
          })),
        )
        return Response.json({
          sent: result.upsertedCount,
          skipped: students.length - result.upsertedCount,
        })
      }
      const contentId = key([
        user.id,
        title,
        instructions,
        fen,
        solution,
        ...(puzzles ? [puzzles] : []),
      ])
      const now = new Date()
      await payload.db.collections['homework-content'].updateOne(
        { _id: contentId },
        {
          $setOnInsert: {
            title,
            instructions,
            fen,
            solution,
            puzzles,
            createdAt: now,
            updatedAt: now,
          },
        },
        { upsert: true, timestamps: false },
      )
      // Only insert new deliveries. Never overwrite existing submissions or feedback.
      const deliveries = await payload.db.collections.homework.bulkWrite(
        students.map((student) => ({
          updateOne: {
            filter: {
              _id: key([contentId, student, dueAt, ...(hasBoard && !stockfish ? ['manual'] : [])]),
            },
            update: {
              $setOnInsert: {
                contentId,
                ...(hasBoard ? { reviewMode: stockfish ? 'stockfish' : 'manual' } : {}),
                student,
                coach: user.id,
                dueAt,
                status: 'assigned',
                createdAt: now,
                updatedAt: now,
              },
            },
            upsert: true,
            timestamps: false,
          },
        })),
      )
      return Response.json({
        success: true,
        sent: deliveries.upsertedCount,
        skipped: students.length - deliveries.upsertedCount,
      })
    } else if (action === 'submit' || action === 'reviewed' || action === 'needs-revision') {
      await updateHomework(
        payload,
        user,
        value('id'),
        action,
        value(action === 'submit' ? 'submission' : 'feedback'),
        value('expectedVersion'),
      )
    } else {
      return Response.json({ error: 'Choose a homework action.' }, { status: 400 })
    }
    return Response.json({ success: true })
  } catch (error) {
    if (error instanceof APIError && error.status < 500) {
      return Response.json({ error: error.message }, { status: error.status })
    }
    console.error('Homework action failed', error)
    return Response.json({ error: 'Unable to save homework.' }, { status: 500 })
  }
}
