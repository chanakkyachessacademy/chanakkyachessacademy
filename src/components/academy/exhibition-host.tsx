import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import { requirePortalUser } from '@/lib/auth/portal-access'
import { exhibitionPath, type StaffPortal } from '@/lib/chess/exhibition-path'
import { simulPosition, type SimulBoard } from '@/lib/chess/simul'

function boardList(boards: SimulBoard[], minutes: number) {
  const now = Date.now()
  return boards.map((board) => simulPosition(board, minutes, now))
}

export async function ExhibitionHost({ portal, id }: { portal: StaffPortal; id: string }) {
  const user = await requirePortalUser(portal === 'management' ? 'admin' : portal, exhibitionPath(portal, id))
  if (!/^[a-f0-9]{24}$/i.test(id)) notFound()
  const payload = await getPayload({ config })
  const event = await payload.findByID({ collection: 'simuls', id, user, overrideAccess: false, depth: 0, disableErrors: true })
  if (!event) notFound()
  const boards = boardList(event.boards as SimulBoard[], event.minutes)
  return (
    <main className="academy-operations p-5">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="space-y-2">
          <Link href={exhibitionPath(portal)} className="text-sm font-medium text-primary hover:underline">Simultaneous exhibitions</Link>
          <h1 className="text-3xl font-bold">{event.title}</h1>
          <p className="text-sm text-muted-foreground">Open a board to copy its invitation link or make your next move.</p>
        </header>
        <ul className="grid gap-3 sm:grid-cols-2">
          {boards.map(({ key, opponentName, result, turn }, index) => (
            <li key={key}>
              <Link href={`/play/simuls/${id}/${key}`} className="block rounded-lg border bg-card p-4 hover:border-primary">
                <span className="font-semibold">Board {index + 1}</span>
                <span className="block text-sm text-muted-foreground">
                  {opponentName ? `${opponentName} · ${result || (turn === 'white' ? 'Your turn' : 'Opponent’s turn')}` : 'Waiting for opponent'}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}
