import type { Classroom } from '@/payload-types'

type Room = Pick<Classroom, 'id' | 'seriesId' | 'title' | 'startsAt' | 'active' | 'coach' | 'batch' | 'student' | 'students' | 'createdAt'>

// Only process records already authorized for this viewer. Never serialize the roster.
export function classroomSummaries(rooms: Room[]) {
  const legacy = new Map<string, { id: string; created: number; dates: Set<string> }>()
  return [...rooms].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map(room => {
    const { id, title, startsAt, active, batch, student, coach } = room
    let seriesId = room.seriesId
    if (!seriesId) {
      const key = JSON.stringify([coach, batch, student, [...(room.students ?? [])].sort(), title, startsAt.slice(11, 16)])
      const created = Date.parse(room.createdAt)
      const previous = legacy.get(key)
      const day = startsAt.slice(0, 10)
      // Old weekly submissions created a sequence of rooms within seconds.
      if (previous && created - previous.created < 60000 && !previous.dates.has(day)) {
        previous.dates.add(day)
        seriesId = previous.id
      } else {
        seriesId = 'legacy-' + id
        legacy.set(key, { id: seriesId, created, dates: new Set([day]) })
      }
    }
    return { id, title, startsAt, active, seriesId, privateLesson: Boolean(student) || !batch }
  })
}

export interface ClassroomItem {
  id: string
  seriesId?: string | null
  title: string
  startsAt: string
  active?: boolean | null
  privateLesson?: boolean
}

export function classroomCards(rooms: ClassroomItem[], now: number, past: boolean) {
  const groups = new Map<string, ClassroomItem[]>()
  for (const room of rooms) {
    if (past !== (!room.active && Date.parse(room.startsAt) < now)) continue
    const key = room.seriesId || room.id
    const group = groups.get(key)
    if (group) group.push(room)
    else groups.set(key, [room])
  }
  const byTime = (a: ClassroomItem, b: ClassroomItem) =>
    (past ? -1 : 1) * (Date.parse(a.startsAt) - Date.parse(b.startsAt))
  const live = (r: ClassroomItem) => Boolean(r.active && Date.parse(r.startsAt) <= now)
  return [...groups.values()].map(sessions => {
    sessions.sort(byTime)
    return { ...(sessions.find(live) ?? sessions[0]), sessions }
  }).sort((a, b) => Number(live(b)) - Number(live(a)) || byTime(a, b))
}
