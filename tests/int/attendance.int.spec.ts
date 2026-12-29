import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import { describe, it, beforeAll, expect } from 'vitest'
import { academyDate } from '@/lib/academy/maintenance'

let payload: Payload

describe('Attendance System Integration', () => {
  let studentId: string
  let coachId: string
  let batchId: string
  let sessionId: string

  beforeAll(async () => {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })

    // Create student
    const student = await payload.create({
      collection: 'users',
      data: {
        email: `student_vitest_${Date.now()}@example.com`,
        password: 'Password123!',
        name: 'Arjun Test Student',
        roles: ['user'],
      },
    })
    studentId = student.id

    // Create coach
    const coach = await payload.create({
      collection: 'users',
      data: {
        email: `coach_vitest_${Date.now()}@example.com`,
        password: 'Password123!',
        name: 'Grandmaster Test Coach',
        roles: ['admin', 'coach'],
      },
    })
    coachId = coach.id
  })

  it('creates an active batch with enrolled student and coach', async () => {
    const batch = await payload.create({
      collection: 'batches',
      data: {
        name: 'Vitest Saturday Masterclass',
        level: 'advanced',
        timing: '10:00 AM - 11:30 AM',
        scheduleDays: ['saturday'],
        coaches: [coachId],
        students: [studentId],
        isActive: true,
      },
    })

    expect(batch).toBeDefined()
    expect(batch.id).toBeDefined()
    expect(batch.name).toBe('Vitest Saturday Masterclass')
    batchId = batch.id
  })

  it('creates an attendance session for the batch', async () => {
    const session = await payload.create({
      collection: 'attendance-sessions',
      data: {
        batch: batchId,
        sessionDate: new Date().toISOString(),
        coach: coachId,
        topic: 'King and Pawn Endgames',
        notes: 'Great tactical participation.',
      },
    })

    expect(session).toBeDefined()
    expect(session.id).toBeDefined()
    expect(session.topic).toBe('King and Pawn Endgames')
    sessionId = session.id
  })

  it('records attendance for the student in the session', async () => {
    const record = await payload.create({
      collection: 'attendance-records',
      data: {
        session: sessionId,
        student: studentId,
        batch: batchId,
        sessionDate: new Date().toISOString(),
        status: 'present',
        remarks: 'Solved all 3 triangulation puzzles.',
      },
    })

    expect(record).toBeDefined()
    expect(record.status).toBe('present')
    const studentRefId = typeof record.student === 'object' ? record.student.id : record.student
    expect(studentRefId).toBe(studentId)
  })

  it('retrieves attendance records and validates student history', async () => {
    const records = await payload.find({
      collection: 'attendance-records',
      where: {
        student: { equals: studentId },
      },
      depth: 1,
    })

    expect(records.totalDocs).toBeGreaterThanOrEqual(1)
    expect(records.docs[0].status).toBe('present')
    expect(records.docs[0].remarks).toBe('Solved all 3 triangulation puzzles.')
  })
  it('scopes coach sessions and records to assigned batches and preserves student self reads', async () => {
    const coach = await payload.create({collection:'users',context:{isSeeding:true},data:{
      roles:['coach'],email:'assigned-'+crypto.randomUUID()+'@example.invalid',password:crypto.randomUUID(),
    }})
    const assigned = await payload.create({collection:'batches',data:{
      name:'Assigned cohort',level:'beginner',coaches:[coach.id],students:[studentId],
    }})
    const staff = {...coach,collection:'users' as const}
    const session = await payload.create({collection:'attendance-sessions',user:staff,overrideAccess:false,
      data:{batch:assigned.id,coach:coach.id,sessionDate:new Date().toISOString()}})
    const row = await payload.create({collection:'attendance-records',user:staff,overrideAccess:false,
      data:{session:session.id,batch:assigned.id,student:studentId,status:'present'}})
    const sessions = await payload.find({collection:'attendance-sessions',user:staff,overrideAccess:false,depth:0})
    expect(sessions.docs.map(doc=>doc.id)).toEqual([session.id])
    const records = await payload.find({collection:'attendance-records',user:staff,overrideAccess:false,depth:0})
    expect(records.docs.map(doc=>doc.id)).toEqual([row.id])
    const student = await payload.findByID({collection:'users',id:studentId})
    const own = await payload.find({collection:'attendance-records',user:{...student,collection:'users'},
      overrideAccess:false,depth:0})
    expect(own.docs.map(doc=>doc.id)).toContain(row.id)
    expect(own.docs.every(doc=>doc.student===studentId)).toBe(true)
    const result = await payload.update({collection:'attendance-records',id:row.id,user:staff,
      overrideAccess:false,data:{remarks:'Reviewed by assigned coach'}})
    expect(result.remarks).toBe('Reviewed by assigned coach')
    await expect(payload.update({collection:'attendance-records',id:row.id,user:staff,
      overrideAccess:false,data:{batch:batchId}})).rejects.toMatchObject({status:403})
    await expect(payload.create({collection:'attendance-sessions',user:staff,overrideAccess:false,
      data:{batch:batchId,coach:coach.id,sessionDate:new Date().toISOString()}})).rejects.toMatchObject({status:403})
    const untouched = await payload.findByID({collection:'attendance-records',id:row.id,depth:0})
    expect(untouched.batch).toBe(assigned.id)

  })

  it('saves leave once and notifies only the assigned coach', async () => {
    const makeUser = async (role: 'coach' | 'user') => ({
      ...await payload.create({
        collection: 'users', context: { isSeeding: true },
        data: { email: `leave-${crypto.randomUUID()}@example.invalid`, password: 'LeaveFixture@2026', roles: [role] },
      }),
      collection: 'users' as const,
    })
    const [student, outsider, coach, otherCoach] = await Promise.all([
      makeUser('user'), makeUser('user'), makeUser('coach'), makeUser('coach'),
    ])
    const batch = await payload.create({
      collection: 'batches', data: { name: 'Leave fixture', level: 'beginner', isActive: true, students: [student.id], coaches: [coach.id] },
    })
    const data = {
      student: outsider.id, batch: batch.id, reason: '  Tournament travel  ',
      date: academyDate(new Date(Date.now() + 86400000)),
    }
    const submit = () => payload.create({ collection: 'attendance-leave-requests', overrideAccess: false, user: student, data, depth: 0 })
    const first = await submit()
    expect(first).toMatchObject({ student: student.id, batch: batch.id, reason: 'Tournament travel' })
    await expect(submit()).rejects.toBeDefined()
    await expect(payload.create({ collection: 'attendance-leave-requests', overrideAccess: false, user: outsider, data })).rejects.toMatchObject({ status: 403 })
    for (const user of [student, coach, outsider, otherCoach]) {
      const result = await payload.find({ collection: 'attendance-leave-requests', user, overrideAccess: false, where: { id: { equals: first.id } } })
      expect(result.totalDocs).toBe(user.id === student.id || user.id === coach.id ? 1 : 0)
      const notices = await payload.find({
        collection: 'notifications', user, overrideAccess: false,
        where: { link: { equals: '/coach/attendance#leave-requests' } },
      })
      expect(notices.totalDocs).toBe(user.id === coach.id ? 1 : 0)
    }
  })
})
