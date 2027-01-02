import { getCurrentUser } from '@/lib/auth'
import { pdfRoster } from '@/lib/pdf-roster'
import { renderWorksheet } from '@/lib/render-worksheet'
import { getPayload } from 'payload'
import config from '@payload-config'

const fail = (error: string, status = 400) => Response.json({ error }, { status })

export async function POST(request: Request) {
  if (
    request.headers.get('x-academy-library') !== '1' ||
    request.headers.get('sec-fetch-site') === 'cross-site'
  )
    return fail('Invalid request.', 403)
  const user = await getCurrentUser()
  if (!user?.roles.includes('coach')) return fail('Coach access required.', 403)
  if (Number(request.headers.get('content-length')) > 2200000)
    return fail('Choose a PDF up to 2 MB.', 413)
  const form = await request.formData().catch(() => null)
  if (!form) return fail('Invalid form.')
  const payload = await getPayload({ config })
  const students = [...new Set(form.getAll('students').map(String))]
  const roster = new Set((await pdfRoster(payload, user)).map((s) => s.id))
  if (students.some((id) => !roster.has(id)))
    return fail('Choose students from your active batches.', 403)
  const id = form.get('id')
  if (id !== null) {
    if (typeof id !== 'string' || !/^[a-f0-9]{24}$/i.test(id) || !students.length)
      return fail('Choose a material and recipients.')
    // Add only verified roster IDs, preserving assignments from other staff even on concurrent shares.
    const result = await payload.db.collections.worksheets.updateOne(
      { _id: id },
      { $addToSet: { students: { $each: students } }, $set: { updatedAt: new Date() } },
    )
    if (!result.matchedCount) return fail('Material no longer available.', 404)
    return Response.json({ id })
  }
  const title = String(form.get('title') ?? '').trim()
  const file = form.get('pdf')
  if (!title || title.length > 150) return fail('Enter a title up to 150 characters.')
  if (!file || typeof file === 'string' || file.size > 2000000)
    return fail('Choose a PDF up to 2 MB.')
  const bytes = Buffer.from(await file.arrayBuffer())
  if (bytes.subarray(0, 5).toString() !== '%PDF-' || !bytes.subarray(-1024).includes('%%EOF'))
    return fail('Choose a complete PDF.')
  const pdf = bytes.toString('base64')
  if (!(await renderWorksheet(pdf, 1, user.id).catch(() => null)))
    return fail('Choose a readable PDF without a password.')
  // Collection API stays admin-only. Only validated fields are accepted through this endpoint.
  const sheet = await payload.create({
    collection: 'worksheets',
    overrideAccess: true,
    depth: 0,
    data: { title, students, pdf },
  })
  return Response.json({ id: sheet.id }, { status: 201 })
}
