import { cache } from 'react'
import { getPayload } from 'payload'
import config from '@payload-config'
import { GalleryView } from './academy-gallery'

const featured = [17, 71, 25, 44, 84, 36, 61, 30]
function rank(id?: number | null) {
  if (!id) return -1
  const index = featured.indexOf(id)
  return index < 0 ? featured.length + id : index
}

export const getAchievementPhotos = cache(async () => {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'achievements',
    overrideAccess: false,
    pagination: false,
    depth: 1,
    sort: '-createdAt',
    where: { isPublished: { equals: true } },
    select: { image: true, title: true, studentName: true, academyPhoto: true },
  })
  return docs
    .sort((a, b) => rank(a.academyPhoto) - rank(b.academyPhoto))
    .flatMap(({ id, image, title, studentName }) => {
      if (
        !image ||
        typeof image !== 'object' ||
        !image.url ||
        !image.mimeType?.startsWith('image/')
      )
        return []
      return [
        {
          id,
          src: image.url,
          thumbnail: image.sizes?.small?.url || image.url,
          name: studentName,
          detail: title === studentName ? 'Student achievement' : title,
          caption: title === studentName ? title : studentName + ' · ' + title,
        },
      ]
    })
})

export async function AcademyGallery({ preview = false }: { preview?: boolean }) {
  const photos = await getAchievementPhotos()
  return <GalleryView preview={preview} photos={photos} />
}
