import test from 'node:test'
import assert from 'node:assert/strict'
import { classroomCards, classroomSummaries } from '../src/lib/classroom-series'

const now = Date.parse('2027-01-04T06:40:00Z')
function room(day: number, seriesId?: string) {
  return {
    id: String(day), seriesId, title: 'Test', coach: 'teacher', batch: 'group',
    createdAt: new Date(now - 100000 + day * 100).toISOString(),
    startsAt: new Date(now + day * 86400000).toISOString(), active: false,
  }
}

test('one card per series, live first and history intact', () => {
  const rooms = [room(2,'a'),room(-2,'a'),room(1,'a'),room(1,'b'),{...room(-1,'a'),active:true}]
  const cards = classroomCards(rooms, now, false)
  assert.equal(cards.length,2)
  assert.equal(cards[0].id,'-1')
  assert.deepEqual(cards[0].sessions.map(s=>s.id),['-1','1','2'])
  assert.equal(classroomCards(rooms, now, true)[0].id,'-2')
})

test('legacy sessions group within the same submission window and audience only', () => {
  const sessions = classroomSummaries([room(2),room(1),{...room(3),batch:'other'},
    {...room(4),createdAt:new Date(now).toISOString()}, {...room(5),coach:'other'}])
  const cards = classroomCards(sessions,now,false)
  assert.equal(cards.length,4)
  assert.equal(cards[0].sessions.length,2)
  assert.equal(cards[0].id,'1')
  assert.ok(!('coach' in sessions[0]) && !('students' in sessions[0]) && !('batch' in sessions[0]))
})
