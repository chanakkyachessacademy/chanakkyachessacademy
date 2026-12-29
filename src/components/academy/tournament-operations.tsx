import { CreateEvent } from './create-event'
import Link from 'next/link'
import { getPayload } from 'payload'
import { ArrowRight, Calendar, MapPin, Trophy } from 'lucide-react'
import config from '@payload-config'
import { requirePortalUser } from '@/lib/auth/portal-access'
import { type StaffPortal } from '@/lib/chess/exhibition-path'
import { tournamentOperationsPath } from './manage-tournament'
import { Badge } from '@/components/ui/badge'
import {
  PortalEmptyState,
  PortalPageHeader,
  formatAcademyDate,
} from '@/components/portal/portal-ui'

export async function TournamentOperations({ portal }: { portal: StaffPortal }) {
  const user = await requirePortalUser(portal === 'management' ? 'admin' : portal)
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'tournaments',
    where: {
      category: { equals: 'student_tournament' },
      pairingFormat: { exists: true, not_equals: null },
    },
    select: {
      name: true,
      slug: true,
      startDate: true,
      resultsPublishedAt: true,
      registrationOpen: true,
      competitionRounds: true,
      players: true,
      pairingFormat: true,
      format: true,
      location: true,
    },
    sort: '-updatedAt',
    limit: 100,
    user,
    overrideAccess: false,
    depth: 0,
  })

  return (
    <div className="academy-operations space-y-6">
      <PortalPageHeader
        title="Tournament pairings"
        description="Choose players, publish pairings and announce the final standings."
      />

      <CreateEvent portal={portal} />
      {!docs.length ? (
        <PortalEmptyState
          icon={Trophy}
          title="No academy tournaments configured yet"
          description="Create a tournament above to start pairing students."
        />
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {docs.map((event) => {
            const started =
              Array.isArray(event.competitionRounds) && event.competitionRounds.length > 0
            const status = event.resultsPublishedAt
              ? 'Results announced'
              : started
                ? 'Active'
                : event.registrationOpen
                  ? 'Registration open'
                  : 'Ready for pairing'
            return (
              <li key={event.id}>
                <Link
                  href={tournamentOperationsPath(portal, event.slug)}
                  className="group flex h-full flex-col justify-between gap-4 rounded-2xl border border-border/80 bg-card p-5 shadow-xs transition-all hover:border-primary/50"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {event.pairingFormat && (
                          <Badge
                            variant="outline"
                            className="border-primary/30 bg-primary/10 text-[11px] font-semibold capitalize text-primary"
                          >
                            {event.pairingFormat.replaceAll('-', ' ')}
                          </Badge>
                        )}
                        {event.format && (
                          <Badge variant="secondary" className="text-[11px] capitalize">
                            {event.format}
                          </Badge>
                        )}
                      </div>
                      <Badge
                        variant="outline"
                        className={
                          status === 'Active'
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-[11px] text-emerald-600 dark:text-emerald-400'
                            : status === 'Registration open'
                              ? 'border-teal-500/30 bg-teal-500/10 text-[11px] text-teal-600 dark:text-teal-400'
                              : 'text-[11px] text-muted-foreground'
                        }
                      >
                        {status}
                      </Badge>
                    </div>

                    <h2 className="text-base font-bold text-foreground group-hover:text-primary">
                      {event.name}
                    </h2>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      {event.startDate && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar aria-hidden="true" className="size-3.5" />
                          {formatAcademyDate(event.startDate)}
                        </span>
                      )}
                      {event.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin aria-hidden="true" className="size-3.5" />
                          {event.location}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-border/60 pt-3 text-xs font-semibold text-primary">
                    <span>
                      {event.players?.length ?? 0} players ·{' '}
                      {event.resultsPublishedAt
                        ? 'Final standings'
                        : started
                          ? 'Manage rounds'
                          : 'Manage players'}
                    </span>
                    <ArrowRight
                      aria-hidden="true"
                      className="size-4 transition-transform group-hover:translate-x-0.5"
                    />
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
