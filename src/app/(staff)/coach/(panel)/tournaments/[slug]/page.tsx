import { ManageTournament } from '@/components/academy/manage-tournament'

export default async function CoachTournament({ params, searchParams }: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ notice?: string }>
}) {
  return <ManageTournament portal="coach" slug={(await params).slug} notice={(await searchParams).notice} />
}
