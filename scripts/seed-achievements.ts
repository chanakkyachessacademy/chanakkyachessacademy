import path from 'node:path'
import type { Payload } from 'payload'

const albums: [number, number, string][] = [
  [5, 5, 'Advith · USA'],
  [6, 17, 'Jananisree Lokeshkumar · Under-7 state and national player'],
  [18, 28, 'Ghazal Susan Shalu · Tournament highlights'],
  [29, 33, 'Ruthvik · Belgium'],
  [34, 39, 'Our players in Canada'],
  [40, 41, 'Chess community'],
  [42, 46, 'Suren · Chennai'],
  [47, 54, 'Sivadarhani · Tournament highlights'],
  [55, 63, 'Shubana · Qatar'],
  [64, 65, 'Tournament awards · Oman'],
  [66, 66, 'Sivakarthik · Qatar'],
  [67, 67, 'Avinash · Qatar'],
  [68, 68, 'Sivakarthik · Qatar'],
  [69, 69, 'Avinash · Qatar'],
  [70, 70, 'Viswabala · Kuwait'],
  [71, 71, 'Dharun · Canada'],
  [78, 83, 'Ruthvik · Belgium'],
  [84, 84, 'Adrena · USA'],
]
export const photos = albums.flatMap(([start, end, caption]) =>
  Array.from({ length: end - start + 1 }, (_, i) => ({ id: start + i, caption })),
)

const context = { disableRevalidate: true }
export async function seedAchievements(payload: Payload) {
  // Administrative import. The numbered originals are stable across caption edits.
  let added = 0
  for (const { id, caption } of photos) {
    const existing = await payload.count({
      collection: 'achievements',
      where: { academyPhoto: { equals: id } },
    })
    if (existing.totalDocs) continue
    const [studentName, detail] = caption.split(' · ')
    const filename = id + '.webp'
    const { docs } = await payload.find({
      collection: 'media',
      where: { and: [{ filename: { equals: filename } }, { alt: { equals: caption } }] },
      limit: 1,
      depth: 0,
    })
    const image =
      docs[0] ??
      (await payload.create({
        collection: 'media',
        data: { alt: caption },
        filePath: path.resolve('public/academy', filename),
        context,
      }))
    await payload.create({
      collection: 'achievements',
      context,
      data: {
        academyPhoto: id,
        studentName,
        title: detail || studentName,
        description: caption,
        image: image.id,
        date: null,
        isPublished: true,
      },
    })
    if (++added % 10 === 0) payload.logger.info('Added ' + added)
  }
  payload.logger.info({ added, total: photos.length })
}
