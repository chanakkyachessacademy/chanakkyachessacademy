import { randomBytes } from 'node:crypto'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import { ArrowRight, Clock, Grid2X2, Plus, Trophy } from 'lucide-react'
import config from '@payload-config'
import { requirePortalUser } from '@/lib/auth/portal-access'
import { exhibitionPath, type StaffPortal } from '@/lib/chess/exhibition-path'
import { blankSimulBoard } from '@/lib/chess/simul'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { PortalEmptyState, PortalPageHeader } from '@/components/portal/portal-ui'

async function createSimul(portal: StaffPortal, form: FormData) {
  'use server'
  const user = await requirePortalUser(portal === 'management' ? 'admin' : portal, exhibitionPath(portal))
  const rawTitle = form.get('title')
  const title = typeof rawTitle === 'string' ? rawTitle.trim() : ''
  const count = Number(form.get('boards'))
  const minutes = Number(form.get('minutes'))
  if (
    !title ||
    title.length > 100 ||
    !Number.isInteger(count) ||
    count < 2 ||
    count > 8 ||
    ![0, 10, 15, 30].includes(minutes)
  ) {
    redirect(exhibitionPath(portal) + '?error=invalid')
  }
  const payload = await getPayload({ config })
  const event = await payload.create({
    collection: 'simuls',
    data: {
      title,
      host: user.id,
      hostName: user.name?.slice(0, 120) || 'Simul host',
      minutes,
      boards: Array.from({ length: count }, () =>
        blankSimulBoard(randomBytes(12).toString('hex'), minutes),
      ),
    },
  })
  redirect(exhibitionPath(portal, event.id))
}

export async function Exhibitions({
  portal,
  error,
}: {
  portal: StaffPortal
  error?: string
}) {
  const user = await requirePortalUser(portal === 'management' ? 'admin' : portal, exhibitionPath(portal))
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'simuls',
    user,
    overrideAccess: false,
    depth: 0,
    sort: '-createdAt',
    limit: 20,
    select: { title: true, minutes: true, boards: true },
  })

  return (
    <div className="academy-operations space-y-6">
      <PortalPageHeader
        title="Simultaneous exhibitions"
        description="Play up to eight students at once, with a separate invitation for each board."
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Create Exhibition Form */}
        <form
          action={createSimul.bind(null, portal)}
          className="space-y-4 rounded-2xl border border-border/80 bg-card p-5 shadow-xs lg:col-span-5"
        >
          <div className="flex items-center gap-2 border-b border-border/60 pb-3">
            <Plus aria-hidden="true" className="size-4 text-primary" />
            <h2 className="text-base font-bold text-foreground">Host an exhibition</h2>
          </div>

          <label className="block space-y-1.5 text-xs font-semibold text-muted-foreground">
            <span>Exhibition name</span>
            <Input
              name="title"
              required
              maxLength={100}
              placeholder="e.g. Friday Evening Simul"
              className="rounded-xl text-sm text-foreground"
            />
          </label>

          <label className="block space-y-1.5 text-xs font-semibold text-muted-foreground">
            <span>Number of boards (2–8)</span>
            <Input
              type="number"
              name="boards"
              required
              min={2}
              max={8}
              defaultValue={4}
              className="rounded-xl font-mono text-sm text-foreground"
            />
          </label>

          <label className="block space-y-1.5 text-xs font-semibold text-muted-foreground">
            <span>Time per player</span>
            <select
              name="minutes"
              className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground"
              defaultValue="0"
            >
              <option value="0">Untimed</option>
              <option value="10">10 minutes</option>
              <option value="15">15 minutes</option>
              <option value="30">30 minutes</option>
            </select>
          </label>

          {error && (
            <p role="alert" className="text-sm font-medium text-destructive">
              Enter an exhibition name and between two and eight boards.
            </p>
          )}

          <Button type="submit" className="w-full rounded-xl font-semibold">
            Create exhibition
          </Button>
        </form>

        {/* Exhibitions List */}
        <section className="space-y-3 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">Your exhibitions</h2>
            {docs.length > 0 && (
              <Badge variant="outline" className="font-mono text-xs">
                {docs.length}
              </Badge>
            )}
          </div>

          {docs.length === 0 ? (
            <PortalEmptyState
              icon={Trophy}
              title="No exhibitions created yet"
              description="Create an exhibition to generate student board links."
            />
          ) : (
            <ul className="space-y-3">
              {docs.map(({ id, title, minutes, boards }) => {
                const boardCount = Array.isArray(boards) ? boards.length : 0
                return (
                  <li key={id}>
                    <Link
                      href={exhibitionPath(portal, id)}
                      className="group flex items-center justify-between gap-4 rounded-2xl border border-border/80 bg-card p-4 shadow-xs transition-all hover:border-primary/45"
                    >
                      <div className="min-w-0 space-y-1">
                        <h3 className="truncate text-sm font-bold text-foreground group-hover:text-primary sm:text-base">
                          {title}
                        </h3>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                          {boardCount > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <Grid2X2 aria-hidden="true" className="size-3.5" />
                              {boardCount} boards
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1">
                            <Clock aria-hidden="true" className="size-3.5" />
                            {minutes ? `${minutes} min` : 'Untimed'}
                          </span>
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary">
                        Host board
                        <ArrowRight
                          aria-hidden="true"
                          className="size-4 transition-transform group-hover:translate-x-0.5"
                        />
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
