import { notFound, redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { findInvitedSimulBoard } from '@/lib/chess/simul-board-access'
import { SimulBoardClient } from './simul-board-client'

export default async function SimulBoardPage({ params }: { params: Promise<{ id: string; board: string }> }) {
  const { id, board } = await params
  if (![id, board].every((part) => /^[a-f0-9]{24}$/i.test(part))) notFound()
  const user = await getCurrentUser()
  if (!user) redirect(`/login?redirect=/play/simuls/${id}/${board}`)
  const access = await findInvitedSimulBoard(id, board, user)
  if (!access) notFound()
  return <SimulBoardClient key={board} id={id} board={board}
    number={access.boards.findIndex(item => item.key === board) + 1} />
}
