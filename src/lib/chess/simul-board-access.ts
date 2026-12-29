import config from '@payload-config'
import { getPayload } from 'payload'
import type { User } from '@/payload-types'
import { getPortal } from '@/lib/portal'
import type { SimulBoard } from './simul'

export async function findInvitedSimulBoard(id: string, board: string, user: User) {
  if (!getPortal(user) || ![id, board].every((value) => /^[a-f0-9]{24}$/i.test(value))) return null
  const payload = await getPayload({ config })
  // The board key admits an authenticated player while its seat is open.
  const event = await payload.findByID({ collection: 'simuls', id, depth: 0, disableErrors: true })
  const boards = event?.boards as SimulBoard[] | undefined
  const match = boards?.find(({ key }) => key === board)
  if (!event || !boards || !match || (match.opponentId && match.opponentId !== user.id && event.host !== user.id)) return null
  return { event, boards, match, payload }
}
