import config from '@payload-config'
import { cache } from 'react'
import { getPayload } from 'payload'

export const linkedStudents = cache(async (guardianId: string) => {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'users',
    where: { guardians: { equals: guardianId } },
    select: { name: true, guardianReportNote: true },
    depth: 0,
    pagination: false,
  })
  return docs
})

export async function hasLinkedStudents(guardianId: string) {
  return (await linkedStudents(guardianId)).length > 0
}
