'use server'
import { getPayload } from 'payload'
import { weekdays, isClockTime } from '@/lib/academy/schedule'
import config from '@payload-config'
import { requirePortalUser } from '@/lib/auth/portal-access'
import { getPortal } from '@/lib/portal'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'

export async function manage(_: string, form: FormData) {
  const user = await requirePortalUser('admin')
  const db = await getPayload({ config })
  const access = { user, overrideAccess: false } as const
  const field = (key: string) => String(form.get(key) ?? '').trim()
  const op = field('operation'),
    id = field('id')
  if (!(id === 'new' && ['branch', 'batch'].includes(op)) && !/^[a-f0-9]{24}$/.test(id))
    return 'Choose a valid record.'
  let destination = ''
  try {
    const name = field('name')
    const stale = 'This record changed. Refresh before continuing.'
    if (['profile', 'branch', 'batch'].includes(op) && (!name || name.length > 120))
      return 'Enter a name of up to 120 characters.'
    if (op === 'profile' || op === 'password') {
      const person = await db.findByID({ ...access, collection: 'users', id, depth: 0 })
      if (getPortal(person) === 'admin' || person.updatedAt !== field('version')) return stale
      if (op === 'password') {
        const password = form.get('password')
        if (typeof password !== 'string' || password.trim().length < 12 || password.length > 128 || password !== form.get('confirmPassword'))
          return 'Enter matching passwords of 12 to 128 characters.'
        await db.update({ ...access, collection: 'users', id, data: { password, sessions: [] } })
      } else {
        const account = { name, email: field('email') }
        if (getPortal(person) === 'student' && form.has('ageGroup')) {
          const ageGroup = field('ageGroup'), birthDate = field('birthDate'), rating = field('rating'), source = field('source')
          const trainingGroup = [...new Set(field('groups').split(',').map(g => g.trim()).filter(Boolean))]
          if (trainingGroup.some(g => g.length > 60) || ageGroup.length > 30 || source.length > 60 ||
            (rating && (!/^\d{1,4}$/.test(rating) || +rating < 1 || !source)) ||
            (birthDate && (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate) || new Date(birthDate).toJSON()?.slice(0,10) !== birthDate || Date.parse(birthDate) > Date.now())))
            return 'Check the groups, birth date and rating. A rating needs a source.'
          await db.update({ ...access, collection: 'users', id, data: { ...account, trainingGroup,
            chessProfile: { ageGroup: ageGroup || null, birthDate: birthDate || null, rating: rating ? Number(rating) : null, source } } })
        } else await db.update({ ...access, collection: 'users', id, data: account })
        revalidatePath('/coach/students')
      }
    } else if (op === 'branch') {
      const data = { name, location: field('location') }
      if (id === 'new')
        destination =
          '/management/branches?id=' +
          (await db.create({ ...access, collection: 'branches', data })).id
      else {
        const branch = await db.findByID({ ...access, collection: 'branches', id, depth: 0 })
        if (branch.updatedAt !== field('version')) return stale
        await db.update({ ...access, collection: 'branches', id, data })
      }
    } else if (op === 'batch') {
      const branch = field('branch'),
        level = field('level'),
        start = field('start'),
        end = field('end')
      const scheduleDays = weekdays.filter((day) => form.getAll('days').includes(day))
      if (!scheduleDays.length || !isClockTime(start) || !isClockTime(end) || start >= end)
        return 'Choose class days and an end time after the start.'
      if (level !== 'beginner' && level !== 'intermediate' && level !== 'advanced')
        return 'Choose a level.'
      await db.findByID({ ...access, collection: 'branches', id: branch, depth: 0 })
      const data = {
        name,
        branch,
        level,
        scheduleDays,
        startsAtLocal: start,
        endsAtLocal: end,
        timing: start + ' – ' + end + ' IST',
      } as const
      if (id === 'new')
        destination =
          '/management/batches?id=' +
          (await db.create({ ...access, collection: 'batches', data })).id
      else {
        const batch = await db.findByID({ ...access, collection: 'batches', id, depth: 0 })
        if (batch.updatedAt !== field('version')) return stale
        await db.update({ ...access, collection: 'batches', id, data })
      }
    } else if (op === 'assign' || op === 'remove') {
      const key = field('group'),
        person = field('person')
      if (key !== 'students' && key !== 'coaches') return 'Choose students or coaches.'
      const batch = await db.findByID({ ...access, collection: 'batches', id, depth: 0 })
      if (batch.updatedAt !== field('version')) return stale
      const ids = (batch[key] ?? []).map((p) => (typeof p === 'string' ? p : p.id))
      if (op === 'assign') {
        const member = await db.findByID({ ...access, collection: 'users', id: person, depth: 0 })
        if (getPortal(member) !== (key === 'students' ? 'student' : 'coach'))
          return 'Choose the correct role.'
        if (ids.includes(person)) return 'Already assigned.'
        ids.push(person)
      } else if (!ids.includes(person)) return stale
      await db.update({
        ...access,
        collection: 'batches',
        id,
        data: { [key]: op === 'remove' ? ids.filter((x) => x !== person) : ids },
      })
      destination = '/management/batches?id=' + id
    } else if (op === 'review') {
      await db.update({ ...access, collection: 'contact', id, data: { read: true } })
    } else if (op === 'create') {
      const student = await db.findByID({ ...access, collection: 'users', id, depth: 0 })
      const amount = Number(field('amount')),
        currency = field('currency')
      if (
        getPortal(student) !== 'student' ||
        !field('title') ||
        !Number.isFinite(amount) ||
        amount <= 0 ||
        (currency !== 'INR' && currency !== 'USD')
      )
        return 'Check the student and fee details.'
      await db.create({
        ...access,
        collection: 'academy-fees',
        data: {
          student: id,
          title: field('title'),
          amount,
          currency,
          dueOn: field('dueOn'),
          status: 'outstanding',
        },
      })
    } else if (op === 'paid' || op === 'waived') {
      const method = field('method')
      if (op === 'paid' && !['Cash', 'UPI', 'Bank transfer', 'Other'].includes(method))
        return 'Choose how the payment was received.'
      const fee = await db.findByID({ ...access, collection: 'academy-fees', id, depth: 0 })
      if (fee.status !== 'outstanding' || fee.settledOrder || fee.updatedAt !== field('version'))
        return 'Fee changed. Refresh before continuing.'
      const orders = await db.count({
        ...access,
        collection: 'academy-checkout-orders',
        where: {
          kind: { equals: 'fee' },
          target: { equals: id },
          state: { in: ['pending', 'paid'] },
        },
      })
      if (orders.totalDocs) return 'Online checkout exists. Reconcile it before continuing.'
      // Admin-only atomic transition. Payload bulk updates can race an online checkout.
      const now = new Date()
      const saved = await db.db.collections['academy-fees'].updateOne(
        { _id: id, status: 'outstanding', updatedAt: new Date(fee.updatedAt), settledOrder: null },
        {
          $set: {
            status: op,
            updatedAt: now,
            ...(op === 'paid'
              ? {
                  manualPaymentMethod: method,
                  manualPaymentRecordedAt: now,
                }
              : {}),
          },
        },
      )
      if (!saved.matchedCount) return 'Fee changed. Refresh before continuing.'
    } else return 'Invalid action.'
  } catch (error) {
    if (error instanceof Error && error.message.includes('overlapping batch'))
      return 'This coach already has an overlapping batch.'
    return 'Unable to save. Check the details and try again.'
  }
  revalidatePath('/management', 'layout')
  if (destination) redirect(destination)
  return 'Saved'
}
