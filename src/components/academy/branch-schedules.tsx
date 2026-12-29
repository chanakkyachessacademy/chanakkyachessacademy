import { createLocalReq, getPayload } from 'payload'
import config from '@payload-config'
import { redirect, notFound } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { AlertCircle, CheckCircle2, Clock } from 'lucide-react'
import { requirePortalUser } from '@/lib/auth/portal-access'
import { batchTimeDefaults, isClockTime, weekdays } from '@/lib/academy/schedule'
import { coachManagedBranches } from '@/access/managed-branches'
import { Button } from '@/components/ui/button'
import { PortalPageHeader } from '@/components/portal/portal-ui'

const branchPaths = { management: '/management/branch-schedules', coach: '/coach/schedule/branches', admin: '/admin/branch-schedules' } as const
type BranchPortal = keyof typeof branchPaths

async function loadManagedBranches(portal: BranchPortal) {
  const user = await requirePortalUser(portal === 'management' ? 'admin' : portal, branchPaths[portal])
  const payload = await getPayload({ config })
  const branches =
    portal === 'coach'
      ? await coachManagedBranches(await createLocalReq({ user }, payload))
      : (
          await payload.find({
            collection: 'branches',
            depth: 0,
            pagination: false,
            user,
            overrideAccess: false,
            select: { name: true },
          })
        ).docs
  return { payload, branches, user }
}

async function updateSchedule(portal: BranchPortal, id: string, form: FormData) {
  'use server'
  const { payload, branches, user } = await loadManagedBranches(portal)
  const path = branchPaths[portal]
  const batch = await payload.findByID({
    collection: 'batches',
    id,
    depth: 0,
    disableErrors: true,
  })
  if (
    !batch ||
    !batch.isActive ||
    typeof batch.branch !== 'string' ||
    !branches.some(({ id }) => id === batch.branch)
  ) {
    notFound()
  }
  const start = form.get('start')
  const end = form.get('end')
  const days = weekdays.filter((day) => form.getAll('days').includes(day))
  if (!isClockTime(start) || !isClockTime(end) || start >= end || !days.length) {
    redirect(`${path}?status=invalid`)
  }
  try {
    // The batch belongs to an authorized branch. Restrict this operation to timetable fields.
    await payload.update({
      collection: 'batches',
      id,
      depth: 0,
      user,
      overrideAccess: false,
      context: { manageBranchSchedule: true },
      data: {
        scheduleDays: days,
        startsAtLocal: start,
        endsAtLocal: end,
        timing: `${start} – ${end} IST`,
      },
    })
  } catch (error) {
    if (error && typeof error === 'object' && 'status' in error && error.status === 409) {
      redirect(`${path}?status=conflict`)
    }
    throw error
  }
  revalidatePath('/coach/schedule')
  redirect(`${path}?status=saved`)
}

export async function BranchSchedules({ portal, status }: { portal: BranchPortal; status?: string }) {
  const { payload, branches } = await loadManagedBranches(portal)
  if (!branches.length && portal === 'coach') notFound()
  const { docs: batches } = await payload.find({
    collection: 'batches',
    depth: 0,
    pagination: false,
    sort: 'name',
    where: { branch: { in: branches.map(({ id }) => id) }, isActive: { equals: true } },
    select: { name: true, branch: true, timing: true, scheduleDays: true, startsAtLocal: true, endsAtLocal: true },
  })

  return (
    <div className="academy-operations space-y-6">
      <PortalPageHeader
        title="Manage branch schedules"
        description="Update batch class days and IST session times for branches you manage."
        backHref={portal === 'coach' ? '/coach/schedule' : undefined}
        backLabel={portal === 'coach' ? 'Back to Academy schedule' : undefined}
      />

      {status && (
        <div
          role="status"
          className={
            status === 'saved'
              ? 'flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-600 dark:text-emerald-400'
              : 'flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-600 dark:text-rose-400'
          }
        >
          {status === 'saved' ? (
            <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
          ) : (
            <AlertCircle aria-hidden="true" className="size-4 shrink-0" />
          )}
          <span>
            {status === 'saved'
              ? 'Schedule saved.'
              : status === 'conflict'
                ? 'A coach already has an overlapping batch.'
                : 'Choose at least one day and a valid start and end time.'}
          </span>
        </div>
      )}

      {!branches.length && (
        <p className="text-sm text-muted-foreground">No branches have been created.</p>
      )}

      <div className="space-y-6">
        {branches.map((branch) => {
          const branchBatches = batches.filter((batch) => batch.branch === branch.id)
          return (
            <section key={branch.id} className="space-y-3">
              <h2 className="text-base font-bold text-foreground">{branch.name}</h2>
              {branchBatches.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground">
                  No active batches in this branch.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {branchBatches.map((batch) => (
                    <form
                      key={batch.id}
                      action={updateSchedule.bind(null, portal, batch.id)}
                      className="space-y-4 rounded-2xl border border-border/80 bg-card p-5 shadow-xs"
                    >
                      <h3 className="text-base font-bold text-foreground">{batch.name}</h3>
                      <fieldset className="space-y-2">
                        <legend className="text-xs font-semibold text-muted-foreground">
                          Class days
                        </legend>
                        <div className="flex flex-wrap gap-1.5">
                          {weekdays.map((day) => (
                            <label key={day} className="cursor-pointer">
                              <input
                                name="days"
                                type="checkbox"
                                value={day}
                                aria-label={day}
                                defaultChecked={batch.scheduleDays?.includes(day)}
                                className="peer sr-only"
                              />
                              <span className="inline-flex rounded-lg border border-border/80 bg-background px-2.5 py-1 text-xs font-medium capitalize text-muted-foreground transition-colors peer-checked:border-primary peer-checked:bg-primary/15 peer-checked:font-semibold peer-checked:text-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring">
                                {day.slice(0, 3)}
                              </span>
                            </label>
                          ))}
                        </div>
                      </fieldset>

                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <label className="space-y-1">
                          <span className="flex items-center gap-1 font-semibold text-muted-foreground">
                            <Clock aria-hidden="true" className="size-3" />
                            Start (IST)
                          </span>
                          <input
                            name="start"
                            type="time"
                            defaultValue={batchTimeDefaults(batch).start}
                            required
                            className="h-10 w-full rounded-xl border border-input bg-background px-3 font-mono text-sm text-foreground"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="flex items-center gap-1 font-semibold text-muted-foreground">
                            <Clock aria-hidden="true" className="size-3" />
                            End (IST)
                          </span>
                          <input
                            name="end"
                            type="time"
                            defaultValue={batchTimeDefaults(batch).end}
                            required
                            className="h-10 w-full rounded-xl border border-input bg-background px-3 font-mono text-sm text-foreground"
                          />
                        </label>
                      </div>

                      <Button type="submit" size="sm" className="academy-action rounded-xl px-5">
                        Save schedule
                      </Button>
                    </form>
                  ))}
                </div>
              )}
            </section>
          )
        })}
      </div>
    </div>
  )
}
