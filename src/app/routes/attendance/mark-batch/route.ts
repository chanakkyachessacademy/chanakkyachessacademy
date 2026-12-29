import { APIError, commitTransaction, createLocalReq, getPayload, initTransaction, killTransaction } from 'payload'
import config from '@payload-config'
import { getCurrentUser } from '@/lib/auth'
import { getPortal } from '@/lib/portal'
import { academyAttendanceDay, attendanceFingerprint, attendanceSession } from '@/lib/academy/attendance-session'

export const dynamic = 'force-dynamic'

type RecordInput = { studentId: string; status: 'present' | 'absent' | 'late' | 'excused'; remarks?: string }
const allowedStatuses = new Set(['present', 'absent', 'late', 'excused'])
const isRecord = (record: RecordInput) => record && typeof record.studentId === 'string' &&
  allowedStatuses.has(record.status) && (record.remarks === undefined || typeof record.remarks === 'string')

export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!user) return Response.json({ error: 'Sign in to save attendance.' }, { status: 401 })
  const portal = getPortal(user)
  if (portal !== 'coach' && portal !== 'admin') return Response.json({ error: 'Staff access required.' }, { status: 403 })

  const body = await request.json().catch(() => null)
  const { owner, operationId, expectedVersion, batchId, sessionDate, topic, notes, records } = body ?? {}
  const day = typeof sessionDate === 'string' && academyAttendanceDay(sessionDate)
  if (!day || typeof batchId !== 'string' || !Array.isArray(records) || !records.length ||
      !records.every(isRecord) || new Set(records.map(record => record.studentId)).size !== records.length ||
      (topic !== undefined && typeof topic !== 'string') || (notes !== undefined && typeof notes !== 'string')) {
    return Response.json({ error: 'Choose a batch, valid date, and one status per student.' }, { status: 400 })
  }
  if (owner !== undefined && owner !== user.id) return Response.json({ error: 'Sign in with the account that saved this attendance.' }, { status: 403 })
  if (operationId !== undefined &&
      (owner !== user.id || typeof operationId !== 'string' || !/^[0-9a-f-]{36}$/i.test(operationId) ||
        (expectedVersion !== null && typeof expectedVersion !== 'string'))) {
    return Response.json({ error: 'Invalid queued attendance operation.' }, { status: 400 })
  }

  const payload = await getPayload({ config })
  const req = await createLocalReq({ user }, payload)
  const options = { user, req, overrideAccess: false as const, depth: 0 }
  const operationKey = operationId ? `${user.id}:${operationId}` : undefined
  const fingerprint = attendanceFingerprint({ batchId, sessionDate, expectedVersion, topic, notes, records })
  try {
    const transactional = await initTransaction(req)
    if (operationKey && !transactional) {
      return Response.json({ error: 'Queued attendance needs a transaction-capable database.' }, { status: 503 })
    }

    const { docs } = await payload.find({
      ...options, collection: 'batches', pagination: false, limit: 1,
      where: { id: { equals: batchId }, ...(portal === 'coach' ? { coaches: { equals: user.id } } : {}) },
    })
    if (!docs.length) throw new APIError('This batch is no longer assigned to your account.', 403)
    const students = new Set((docs[0].students || []).map(student => typeof student === 'string' ? student : student.id))
    if (records.some(record => !students.has(record.studentId))) throw new APIError('The roster changed. Review the latest batch before saving.', 409)

    if (operationKey) {
      const receipt = (await payload.find({
        collection: 'attendance-operations', req, depth: 0, pagination: false, where: { operationKey: { equals: operationKey } }, limit: 1,
      })).docs[0]
      if (receipt) {
        if (receipt.fingerprint !== fingerprint) throw new APIError('This operation ID has already been used.', 409)
        if (transactional) await commitTransaction(req)
        return Response.json({ success: true, sessionId: receipt.sessionId, replayed: true })
      }
    }

    const before = await attendanceSession(req, batchId, day)
    const existingStudents = new Set(before.records.map(row => typeof row.student === 'string' ? row.student : row.student.id))
    if (before.duplicateSessions || existingStudents.size !== before.records.length) {
      throw new APIError('Duplicate attendance records need staff review before this session can be saved.', 409)
    }
    if (expectedVersion !== undefined && expectedVersion !== before.version) {
      throw new APIError('Attendance changed since this copy was opened. Review the latest session before resaving.', 409)
    }

    const session = before.session
      ? await payload.update({
          ...options, collection: 'attendance-sessions', id: before.session.id,
          data: { coach: user.id, topic: topic ?? before.session.topic, notes: notes ?? before.session.notes },
        })
      : await payload.create({
          ...options, collection: 'attendance-sessions',
          data: { batch: batchId, sessionDate: new Date(day.day).toISOString(), coach: user.id, topic: topic || 'Regular Training Session', notes: notes ?? '' },
        })
    const existing = new Map(before.records.map(row => [typeof row.student === 'string' ? row.student : row.student.id, row.id]))
    for (const record of records as RecordInput[]) {
      const data = { batch: batchId, sessionDate: session.sessionDate, status: record.status, remarks: record.remarks ?? '' }
      const id = existing.get(record.studentId)
      if (id) await payload.update({ ...options, collection: 'attendance-records', id, data })
      else await payload.create({ ...options, collection: 'attendance-records', data: { ...data, session: session.id, student: record.studentId } })
    }

    if (operationKey) {
      await payload.create({ collection: 'attendance-operations', req, data: { operationKey, fingerprint, sessionId: session.id } })
    }
    if (transactional) await commitTransaction(req)
    return Response.json({ success: true, sessionId: session.id, recordsCount: records.length })
  } catch (error) {
    await killTransaction(req)
    if (error instanceof APIError && error.status < 500) return Response.json({ error: error.message }, { status: error.status })
    const mongoCode = error && typeof error === 'object' && 'code' in error ? error.code : undefined
    if (mongoCode === 11000 || mongoCode === 112 || mongoCode === 251) {
      return Response.json({ error: 'Another save is completing. Try syncing again.' }, { status: 503 })
    }
    payload.logger.error({ err: error, msg: 'Attendance save failed' })
    return Response.json({ error: 'Attendance could not be confirmed. Try again.' }, { status: 500 })
  }
}
