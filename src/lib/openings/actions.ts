'use server'
import config from '@payload-config'
import { getPayload } from 'payload'
import { requirePortalUser } from '@/lib/auth/portal-access'
import { linkedStudents } from '@/lib/academy/guardians'
import type { ExternalGame } from '@/lib/chess/external-games'
import { type Book, type Library, type Score, assess, validateBook, schedule, day } from './study'

async function scope(coach: boolean) {
  const user = await requirePortalUser(coach ? 'coach' : 'student')
  const db = await getPayload({ config })
  // Students cannot read batch membership. Project only their current coach IDs internally.
  const { docs } = await db.find({
    collection: 'batches',
    depth: 0,
    pagination: false,
    ...(coach ? { user, overrideAccess: false } : { overrideAccess: true }),
    where: { isActive: { equals: true }, [coach ? 'coaches' : 'students']: { equals: user.id } },
    select: coach ? { students: true, name: true } : { coaches: true },
  })
  const batches = coach
    ? docs.map((b) => ({
        id: b.id,
        name: b.name,
        students: (b.students || []).map((s) => (typeof s === 'string' ? s : s.id)),
      }))
    : []
  const roster = new Set(batches.flatMap((b) => b.students))
  const coaches = docs.flatMap((b) =>
    (b.coaches || []).map((c) => (typeof c === 'string' ? c : c.id)),
  )
  return { db, user, batches, roster, coaches }
}
export async function library(coach: boolean): Promise<Library> {
  const { db, user, batches, roster, coaches } = await scope(coach)
  const [books, names] = await Promise.all([
    db.find({
      collection: 'opening-studies',
      depth: 0,
      pagination: false,
      sort: '-createdAt',
      where: coach
        ? { coach: { equals: user.id } }
        : { students: { equals: user.id }, coach: { in: coaches } },
    }),
    roster.size
      ? db.find({
          collection: 'users',
          depth: 0,
          pagination: false,
          where: { id: { in: [...roster] } },
          select: { name: true },
        })
      : null,
  ])
  const assignments = books.docs.map((b) => ({
    id: b.id,
    book: b.book as unknown as Book,
    due: b.due,
    students: coach ? b.students.filter((id) => roster.has(id)) : [user.id],
  }))
  const scores: Score[] = assignments.length
    ? (
        await db.find({
          collection: 'opening-scores',
          depth: 0,
          pagination: false,
          where: {
            study: { in: assignments.map((b) => b.id) },
            student: { in: coach ? [...roster] : [user.id] },
          },
        })
      ).docs.map((d) => d.summary as unknown as Score)
    : []
  return {
    assignments,
    batches,
    people: (names?.docs || []).map((p) => ({ id: p.id, name: p.name || 'Student' })),
    scores,
  }
}
export async function publish(book: Book, ids: string[], due: string) {
  const { db, user, roster } = await scope(true)
  if (!Array.isArray(ids) || !ids.length || ids.some((id) => !roster.has(id)))
    throw Error('Choose assigned students')
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(due) ||
    due < day() ||
    new Date(due).toISOString().slice(0, 10) !== due
  )
    throw Error('Invalid due date')
  if (JSON.stringify(book).length > 200000) throw Error('Split this study into smaller books')
  validateBook(book)
  const saved = await db.create({
    collection: 'opening-studies',
    data: { coach: user.id, students: [...new Set(ids)], book, due },
  })
  return saved.id
}
export async function record(
  study: string,
  chapter: number,
  side: string,
  moves: string[],
  mode: string,
) {
  const { db, user, coaches } = await scope(false)
  if (
    typeof study !== 'string' ||
    !Number.isInteger(chapter) ||
    !['Practice', 'Test', 'Random', 'Speed', 'Review'].includes(mode)
  )
    throw Error('Invalid attempt')
  const doc = await db.findByID({ collection: 'opening-studies', id: study, depth: 0 })
  if (!doc.students.includes(user.id) || !coaches.includes(doc.coach)) throw Error('Not assigned')
  const result = assess((doc.book as unknown as Book).chapters[chapter], side, moves)
  const attemptKey = [study, user.id, chapter].join(':')
  const old = (
    await db.find({
      collection: 'opening-scores',
      where: { attemptKey: { equals: attemptKey } },
      limit: 1,
      depth: 0,
    })
  ).docs[0]
  const summary: Score = {
    student: user.id,
    study,
    chapter,
    mode,
    ...schedule(old?.summary as unknown as Score | undefined, result),
  }
  if (old) await db.update({ collection: 'opening-scores', id: old.id, data: { summary } })
  else
    await db.create({
      collection: 'opening-scores',
      data: { attemptKey, study, student: user.id, summary },
    })
  return summary
}
export async function familyScores() {
  const guardian = await requirePortalUser('student')
  const children = await linkedStudents(guardian.id)
  if (!children.length) return []
  const db = await getPayload({ config })
  const rows = await db.find({
    collection: 'opening-scores',
    depth: 0,
    pagination: false,
    where: { student: { in: children.map((c) => c.id) } },
  })
  return children.map((c) => {
    const scores = rows.docs
      .filter((r) => r.student === c.id)
      .map((d) => d.summary as unknown as Score)
    return {
      id: c.id,
      name: c.name,
      completed: scores.length,
      correct: scores.reduce((n, s) => n + s.correct, 0),
      attempts: scores.reduce((n, s) => n + s.attempts, 0),
    }
  })
}
export async function recentGames(coach: boolean, id: string) {
  const { db, roster, user } = await scope(coach)
  if (coach ? !roster.has(id) : user.id !== id) throw Error('Outside your roster')
  const rows = await db.find({
    collection: 'external-game-archives',
    where: { owner: { equals: id } },
    limit: 2,
    depth: 0,
    select: { username: true, games: true, provider: true },
  })
  return rows.docs.flatMap((row) =>
    ((row.games || []) as unknown as ExternalGame[]).slice(0, 40).flatMap((g) => {
      const side =
        g.white.name.toLowerCase() === row.username.toLowerCase()
          ? 'w'
          : g.black.name.toLowerCase() === row.username.toLowerCase()
            ? 'b'
            : ''
      if (!side || g.initialFen) return []
      return [{ provider: row.provider, side, pgn: g.pgn, result: g.result, title: g.title }]
    }),
  )
}
