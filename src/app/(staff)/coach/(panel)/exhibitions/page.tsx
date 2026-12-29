import { Exhibitions } from '@/components/academy/exhibitions'

export default async function CoachExhibitions({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return <Exhibitions portal="coach" error={(await searchParams).error} />
}
