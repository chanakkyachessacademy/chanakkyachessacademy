import { getPayload } from 'payload'
import config from '@payload-config'
import { requirePortalUser } from '@/lib/auth/portal-access'
import { getPortal } from '@/lib/portal'
import { batchTimeDefaults, weekdays } from '@/lib/academy/schedule'
import { notFound } from 'next/navigation'
import { Action } from './controls'

export async function Directory({
  preferredBranch,
  kind,
  id,
  q,
  page,
}: {
  preferredBranch: string
  kind: 'branches' | 'batches'
  id: string
  q: string
  page: number
}) {
  const user = await requirePortalUser('admin')
  const db = await getPayload({ config })
  const access = { user, overrideAccess: false, depth: 0 } as const
  const path = '/management/' + kind
  const noun = kind === 'branches' ? 'branch' : 'batch'
  if (!id) {
    const data = await db.find({
      ...access,
      collection: kind,
      sort: 'name',
      page,
      limit: 20,
      where: q ? { name: { like: q } } : {},
    })
    const url = (n: number) => '?' + new URLSearchParams({ q, page: String(n) })
    return (
      <>
        <form className="search">
          <input
            name="q"
            aria-label="Search by name"
            defaultValue={q}
            placeholder="Search by name"
          />
          <button className="act">Search</button>
          <a href={path}>Reset</a>
          <a href="?id=new">+ Add {noun}</a>
        </form>
        <article>
          <h2>
            {data.totalDocs} {kind}
          </h2>
          {data.docs.map((item) => (
            <div className="line" key={item.id}>
              <div>
                <a href={'?id=' + item.id}>{item.name}</a>
                <p>
                  {'level' in item
                    ? [item.level, item.timing, item.isActive ? 'Active' : 'Inactive']
                        .filter(Boolean)
                        .join(' · ')
                    : item.location}
                </p>
              </div>
              {'level' in item && (
                <span>
                  {item.coaches?.length || 0} {item.coaches?.length === 1 ? 'coach' : 'coaches'} ·{' '}
                  {item.students?.length || 0} {item.students?.length === 1 ? 'student' : 'students'}
                </span>
              )}
              <a href={'?id=' + item.id}>Manage</a>
            </div>
          ))}
          {!data.docs.length && <p>No matching {kind}.</p>}
          <footer>
            {data.hasPrevPage && <a href={url(page - 1)}>Previous</a>}
            {data.hasNextPage && <a href={url(page + 1)}>Next</a>}
          </footer>
        </article>
      </>
    )
  }
  if (id !== 'new' && !/^[a-f0-9]{24}$/.test(id)) notFound()
  const back = <a href={path}>← All {kind}</a>
  const name = (value?: string) => (
    <label>
      Name
      <input name="name" required maxLength={120} defaultValue={value} />
    </label>
  )
  if (kind === 'branches') {
    const branch =
      id === 'new'
        ? null
        : await db.findByID({ ...access, collection: 'branches', id, disableErrors: true })
    if (!branch && id !== 'new') notFound()
    const classes = branch
      ? await db.find({
          ...access,
          collection: 'batches',
          where: { branch: { equals: id } },
          pagination: false,
          sort: 'name',
        })
      : null
    return (
      <>
        {back}
        <article className="roster-editor">
          <h2>{branch?.name || 'New branch'}</h2>
          <Action
            operation="branch"
            id={id}
            version={branch?.updatedAt}
            label={branch ? 'Save branch' : 'Create branch'}
          >
            {name(branch?.name)}
            <label>
              Location
              <input name="location" maxLength={240} defaultValue={branch?.location || ''} />
            </label>
          </Action>
        </article>
        {classes && (
          <article>
            <h2>Batches ({classes.totalDocs})</h2>
            {classes.docs.map((b) => (
              <p key={b.id}>
                <a href={'/management/batches?id=' + b.id}>{b.name}</a> · {b.students?.length || 0}{' '}
                {b.students?.length === 1 ? 'student' : 'students'}
              </p>
            ))}
            <a href={'/management/batches?id=new&branch=' + branch?.id}>+ Add batch</a>
          </article>
        )}
      </>
    )
  }
  const batch =
    id === 'new'
      ? null
      : await db.findByID({ ...access, collection: 'batches', id, disableErrors: true })
  if (!batch && id !== 'new') notFound()
  const branches = await db.find({
    ...access,
    collection: 'branches',
    pagination: false,
    sort: 'name',
  })
  if (!branches.totalDocs)
    return (
      <>
        {back}
        <a href="/management/branches?id=new">Create a branch first</a>
      </>
    )
  const people = batch
    ? (
        await db.find({
          ...access,
          collection: 'users',
          pagination: false,
          sort: 'name',
          select: { name: true, email: true, roles: true },
        })
      ).docs
    : []
  const branch = batch ? batch.branch : branches.docs.find(b => b.id === preferredBranch)?.id
  return (
    <>
      {back}
      <article className="roster-editor">
        <h2>{batch?.name || 'New batch'}</h2>
        <Action
          operation="batch"
          id={id}
          version={batch?.updatedAt}
          label={batch ? 'Save batch' : 'Create batch'}
        >
          {name(batch?.name)}
          <label>
            Branch
            <select
              required
              name="branch"
              defaultValue={typeof branch === 'string' ? branch : branch?.id || ''}
            >
              <option value="">Choose branch</option>
              {branches.docs.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Level
            <select name="level" defaultValue={batch?.level || 'intermediate'}>
              {['beginner', 'intermediate', 'advanced'].map((x) => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
            </select>
          </label>
          <label>
            Start (IST)
            <input required type="time" name="start" defaultValue={batchTimeDefaults(batch).start} />
          </label>
          <label>
            End (IST)
            <input required type="time" name="end" defaultValue={batchTimeDefaults(batch).end} />
          </label>
          <fieldset className="days">
            <legend>Class days</legend>
            {weekdays.map((d) => (
              <label key={d}>
                <input
                  type="checkbox"
                  name="days"
                  value={d}
                  defaultChecked={batch?.scheduleDays?.includes(d)}
                />
                {d}
              </label>
            ))}
          </fieldset>
        </Action>
      </article>
      {batch &&
        (['coaches', 'students'] as const).map((group) => {
          const ids = (batch[group] || []).map((v) => (typeof v === 'string' ? v : v.id))
          const options = people.filter(
            (v) =>
              getPortal(v) === (group === 'students' ? 'student' : 'coach') && !ids.includes(v.id),
          )
          return (
            <article key={group} className="roster-editor">
              <h2>
                {group === 'students' ? 'Enrolled students' : 'Assigned coaches'} ({ids.length})
              </h2>
              {ids.map((person) => {
                const member = people.find((v) => v.id === person)
                return (
                  <div className="line" key={person}>
                    <div>
                      <a href={'/management/' + group + '?id=' + person}>
                        {member?.name || member?.email || 'Unknown account'}
                      </a>
                      <p>{member?.email}</p>
                    </div>
                    <Action
                      operation="remove"
                      id={id}
                      version={batch.updatedAt}
                      label="Remove"
                      confirmText={
                        'Remove ' + (member?.name || 'this person') + ' from ' + batch.name + '?'
                      }
                    >
                      <input type="hidden" name="group" value={group} />
                      <input type="hidden" name="person" value={person} />
                    </Action>
                  </div>
                )
              })}
              {options.length > 0 ? (
                <Action
                  operation="assign"
                  id={id}
                  version={batch.updatedAt}
                  label={group === 'students' ? 'Enrol student' : 'Assign coach'}
                >
                  <input type="hidden" name="group" value={group} />
                  <label>
                    {group === 'students' ? 'Student' : 'Coach'}
                    <select name="person" required defaultValue="">
                      <option value="">Choose an account</option>
                      {options.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name} · {v.email}
                        </option>
                      ))}
                    </select>
                  </label>
                </Action>
              ) : (
                <p>No more {group} available.</p>
              )}
            </article>
          )
        })}
    </>
  )
}
