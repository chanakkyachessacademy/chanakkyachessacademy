'use server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { getCurrentUser } from '@/lib/auth'
import { getPortal } from '@/lib/portal'
import { revalidatePath } from 'next/cache'

export async function issueCertificate(_: string, form: FormData) {
  const user = await getCurrentUser()
  if (!user || getPortal(user) !== 'admin') return 'Sign in as an academy administrator.'
  const db = await getPayload({ config })
  const value = (key: string) => String(form.get(key) || '').trim()
  const student = value('student'),
    event = value('event'),
    result = value('result'),
    eventDate = value('eventDate')
  try {
    const person = await db.findByID({
      collection: 'users',
      id: student,
      user,
      overrideAccess: false,
      depth: 0,
    })
    if (person.name?.trim() !== value('recipient'))
      return 'The name changed. Refresh and review the student again.'
    await db.create({
      collection: 'certificates',
      user,
      overrideAccess: false,
      data: { student, event, result, eventDate, recipient: value('recipient') },
    })
  } catch {
    return 'Could not issue. Check the details and whether this certificate already exists.'
  }
  revalidatePath('/management/certificates')
  revalidatePath('/dashboard/certificates')
  return 'Certificate issued.'
}
