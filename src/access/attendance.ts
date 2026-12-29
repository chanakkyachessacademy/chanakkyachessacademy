import { APIError, type Access, type CollectionBeforeValidateHook, type PayloadRequest, type Where } from 'payload'

export const isCoachOrAdmin: Access = ({ req: { user } }) => {
  return Boolean(user?.roles?.includes('admin') || user?.roles?.includes('coach'))
}

export const isAdmin: Access = ({ req: { user } }) => {
  return Boolean(user?.roles?.includes('admin'))
}

async function assignedBatches(req: PayloadRequest) {
  const { docs } = await req.payload.find({
    collection: 'batches', req, where: { coaches: { equals: req.user!.id } },
    select: { name: true }, depth: 0, pagination: false,
  })
  return docs.map(batch => batch.id)
}

export const assignedSessionAccess: Access = async ({ req }) => {
  if (req.user?.roles.includes('admin')) return true
  if (!req.user?.roles.includes('coach')) return false
  return { batch: { in: await assignedBatches(req) } }
}

export const assignedRecordAccess: Access = async ({ req }) => {
  if (req.user?.roles.includes('admin')) return true
  if (!req.user?.roles.includes('coach')) return false
  const ids = await assignedBatches(req)
  const { docs } = await req.payload.find({
    collection: 'attendance-sessions', req, where: { batch: { in: ids } },
    select: { topic: true }, depth: 0, pagination: false,
  })
  const scope: Where = { and: [
    { session: { in: docs.map(session => session.id) } },
    { or: [{ batch: { in: ids } }, { batch: { exists: false } }] },
  ] }
  return scope
}

export const ownAttendanceOnly: Access = args => {
  if (!args.req.user) return false
  if (args.req.user.roles.some(role => role === 'admin' || role === 'coach')) return assignedRecordAccess(args)
  return { student: { equals: args.req.user.id } }
}

function relationshipId(value: unknown): string | undefined {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object' && 'id' in value && typeof value.id === 'string') return value.id
}

export const validateCoachAttendance: CollectionBeforeValidateHook = async ({ req, data, originalDoc, collection }) => {
  const user = req.user
  if (!data || !user?.roles.includes('coach') || user.roles.includes('admin')) return data
  const input = { ...originalDoc, ...data }
  let batchId = relationshipId(input.batch)
  const denied = () => new APIError('Attendance must belong to your assigned cohort.', 403)
  const record = collection.slug === 'attendance-records'
  if (record) {
    const sessionId = relationshipId(input.session)
    if (!sessionId) throw denied()
    const session = await req.payload.findByID({ collection: 'attendance-sessions', id: sessionId, req, depth: 0, disableErrors: true })
    const sessionBatch = relationshipId(session?.batch)
    if (!sessionBatch || (batchId && batchId !== sessionBatch)) throw denied()
    batchId = sessionBatch
  }
  if (!batchId) throw denied()
  const batch = await req.payload.findByID({ collection: 'batches', id: batchId, req, depth: 0, disableErrors: true })
  if (!batch?.coaches?.some(coach => relationshipId(coach) === user.id)) throw denied()
  if (record) {
    if (!batch.students?.some(student => relationshipId(student) === relationshipId(input.student))) throw denied()
    return { ...data, batch: batchId }
  }
  if (data.coach && relationshipId(data.coach) !== user.id) throw denied()
  return data
}
