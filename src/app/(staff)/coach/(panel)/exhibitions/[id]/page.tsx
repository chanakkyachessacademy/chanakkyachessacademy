import { ExhibitionHost } from '@/components/academy/exhibition-host'

export default async function CoachExhibition({ params }: { params: Promise<{ id: string }> }) {
  return <ExhibitionHost portal="coach" id={(await params).id} />
}
