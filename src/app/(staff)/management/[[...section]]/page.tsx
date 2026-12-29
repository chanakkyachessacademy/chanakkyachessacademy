import { PuzzleDesk } from '@/components/homework/puzzle-desk'
import { Directory } from '../directory'
import { createLocalReq } from 'payload'
import { CertificateDesk } from '@/components/academy/certificate-desk'
import { QuizDesk } from '@/components/academy/quiz-desk'
import { CourseDesk } from '@/components/academy/course-desk'
import { BranchSchedules } from '@/components/academy/branch-schedules'
import { StudentMemberships } from '@/components/academy/student-memberships'
import { WhatsAppFeeAdmin } from '@/components/academy/whatsapp-fee-admin'
import { Exhibitions } from '@/components/academy/exhibitions'
import { ExhibitionHost } from '@/components/academy/exhibition-host'
import { ManageTournament } from '@/components/academy/manage-tournament'
import { TournamentOperations } from '@/components/academy/tournament-operations'
import { StaffAiTools } from '@/components/academy/staff-ai-tools'
import { reportStudents } from '@/lib/academy/report-students'
import Link from 'next/link'
import { getPayload, type Where } from 'payload'
import config from '@payload-config'
import { notFound } from 'next/navigation'
import { requirePortalUser } from '@/lib/auth/portal-access'
import { academyDate } from '@/lib/academy/calendar'
import { studentMembership } from '@/lib/academy/student-memberships'
import { ArrowUpRight, GraduationCap, Users, Mail, Wallet } from 'lucide-react'
import { Action } from '../controls'
import type { AcademyFee } from '@/payload-types'

const base = '/management'
const titles = {
  branches: 'Branches',
  batches: 'Batches',
  overview: 'Overview',
  students: 'Students',
  coaches: 'Coaches',
  fees: 'Fees',
  attendance: 'Attendance',
  inquiries: 'Inquiries',
  account: 'Account',
}
const descriptions = {
  overview: 'Track enrolment, payments and upcoming classes.',
  students: 'Manage student profiles, memberships and fees.',
  coaches: 'Update coach profiles and review teaching schedules.',
  branches: 'Manage academy locations and their batches.',
  batches: 'Set class times, assign coaches and enrol students.',
  inquiries: 'Review messages and follow up on new inquiries.',
  fees: 'Review collections and manage outstanding payments.',
  attendance: 'Check attendance records and leave requests.',
  account: 'Manage your administrator profile.',
}
const tools = {
  courses: 'Courses',
  quizzes: 'Quizzes',
  certificates: 'Certificates',
  'puzzle-library': 'Puzzle library',
  'branch-schedules': 'Branch schedules',
  'student-memberships': 'Memberships',
  'tournament-pairings': 'Tournament pairings',
  exhibitions: 'Exhibitions',
  'ai-tools': 'AI tools',
  'whatsapp-fee-reminders': 'WhatsApp reminders',
}
const nameOf = (x?: string | { name?: string | null } | null) =>
  typeof x === 'object' ? x?.name || 'Unnamed' : x
const money = (amount: number, currency: string) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency }).format(amount)
const time = (date: string) =>
  new Date(date).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  })
const students: Where = {
  and: [{ roles: { equals: 'user' } }, { roles: { not_in: ['admin', 'coach'] } }],
}
const coaches: Where = { and: [{ roles: { equals: 'coach' } }, { roles: { not_in: ['admin'] } }] }
const unread = { read: { not_equals: true } }

function chart(title: string, rows: [string, number, string][]) {
  const max = Math.max(1, ...rows.map((r) => r[1]))
  return (
    <article>
      <h2>{title}</h2>
      {rows.map(([label, value, href]) => (
        <a className="bar" key={label} href={href}>
          <span>{label}</span>
          <meter min={0} max={max} value={value} />
          <b>{value}</b>
        </a>
      ))}
    </article>
  )
}
function Fee({ fee }: { fee: AcademyFee }) {
  const amount = money(fee.amount, fee.currency)
  return (
    <article className="line">
      <div>
        <strong>{fee.title}</strong>
        <p>
          {nameOf(fee.student)} · Due {fee.dueOn}
        </p>
        {fee.status === 'paid' && fee.manualPaymentRecordedAt && (
          <p>
            {fee.manualPaymentMethod} · Recorded{' '}
            {new Date(fee.manualPaymentRecordedAt).toLocaleDateString('en-IN', {
              timeZone: 'Asia/Kolkata',
              dateStyle: 'medium',
            })}
          </p>
        )}
      </div>
      <strong>{amount}</strong>
      <small>{fee.status}</small>
      {fee.status === 'outstanding' &&
        (['paid', 'waived'] as const).map((op) => (
          <Action
            key={op}
            operation={op}
            id={fee.id}
            version={fee.updatedAt}
            label={op === 'paid' ? 'Record payment' : 'Waive'}
            confirmText={
              'Mark ' +
              nameOf(fee.student) +
              ' · ' +
              fee.title +
              ' (' +
              amount +
              ') as ' +
              op +
              '? This changes the student balance.'
            }
          >
            {op === 'paid' && (
              <select name="method" aria-label="Payment method" required defaultValue="">
                <option value="" disabled>
                  Payment method
                </option>
                <option>Cash</option>
                <option>UPI</option>
                <option>Bank transfer</option>
                <option>Other</option>
              </select>
            )}
          </Action>
        ))}
    </article>
  )
}
export default async function Management({
  params,
  searchParams,
}: {
  params: Promise<{ section?: string[] }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const user = await requirePortalUser('admin')
  const db = await getPayload({ config })
  const access = { user, overrideAccess: false } as const
  const section = (await params).section?.join('/') || 'overview'

  const query = await searchParams
  const val = (key: string) =>
    typeof query[key] === 'string' ? query[key].trim().slice(0, 100) : ''
  const q = val('q'),
    filter = val('filter'),
    id = val('id'),
    page = Math.max(1, Math.min(10000, parseInt(val('page')) || 1))
  if (Object.hasOwn(tools, section)) {
    const event = val('event')
    return (
      <div className="management-tool">
        {section === 'certificates' && <CertificateDesk />}
        {section === 'quizzes' && <QuizDesk portal="admin" id={val('id')} />}
        {section === 'courses' && <CourseDesk portal="admin" />}
        {section === 'branch-schedules' && (
          <BranchSchedules portal="management" status={val('status')} />
        )}
        {section === 'student-memberships' && (
          <StudentMemberships management req={await createLocalReq({ user }, db)} query={query} />
        )}
        {section === 'whatsapp-fee-reminders' && <WhatsAppFeeAdmin />}
        {section === 'exhibitions' &&
          (event ? (
            <ExhibitionHost portal="management" id={event} />
          ) : (
            <Exhibitions portal="management" error={val('error')} />
          ))}
        {section === 'tournament-pairings' &&
          (event ? (
            <ManageTournament portal="management" slug={event} notice={val('notice')} />
          ) : (
            <TournamentOperations portal="management" />
          ))}
        {section === 'ai-tools' && (
          <StaffAiTools title="Academy AI tools" students={await reportStudents(user)} />
        )}
        {section === 'puzzle-library' && <PuzzleDesk user={user.id} coach={false} />}
      </div>
    )
  }
  if (!Object.hasOwn(titles, section)) notFound()
  const opts = { ...access, page, limit: 10, depth: 1 }
  const today = academyDate(new Date())
  const sessions: Where = {
    status: { in: ['confirmed', 'rescheduled'] },
    scheduledAt: { greater_than_equal: new Date().toISOString() },
  }
  const link = (changes: Record<string, string>) =>
    '?' + new URLSearchParams({ q, filter, id, ...changes })
  function footer(data: { totalDocs: number; totalPages: number }) {
    return (
      <footer>
        {data.totalDocs
          ? data.totalDocs + (data.totalDocs === 1 ? ' record' : ' records')
          : 'No matching records'}{' '}
        {data.totalPages > 1 && (
          <span>
            Page {page} of {data.totalPages}
          </span>
        )}
        {page > 1 && <a href={link({ page: String(page - 1) })}>← Previous</a>}{' '}
        {page < data.totalPages && <a href={link({ page: String(page + 1) })}>Next →</a>}
      </footer>
    )
  }
  function search(filters: string[], placeholder: string) {
    return (
      <form className="search">
        <input name="q" aria-label="Search" placeholder={placeholder} defaultValue={q} />
        <select name="filter" aria-label="Filter" defaultValue={filter}>
          <option value="">All</option>
          {filters.map((f) => (
            <option key={f} value={f}>
              {/^\d+$/.test(f) ? 'Joined in last ' + f + 'd' : f}
            </option>
          ))}
        </select>
        <button className="act">Apply</button>
        <a href={base + '/' + section}>Reset</a>
      </form>
    )
  }
  async function attendance() {
    const rows = await Promise.all(
      ['present', 'late', 'absent', 'excused'].map(
        async (status) =>
          [
            status,
            (
              await db.count({
                ...access,
                collection: 'attendance-records',
                where: { status: { equals: status } },
              })
            ).totalDocs,
            base + '/attendance?filter=' + status,
          ] as [string, number, string],
      ),
    )
    return chart('Attendance records', rows)
  }
  async function schedule(coach?: string) {
    const data = await db.find({
      ...access,
      collection: 'one-on-one-sessions',
      limit: 5,
      depth: 1,
      sort: 'scheduledAt',
      where: coach ? { ...sessions, coach: { equals: coach } } : sessions,
    })
    return (
      <article>
        <h2>Upcoming sessions · IST</h2>
        {data.docs.map((s) => (
          <p key={s.id}>
            {time(s.scheduledAt)} · {nameOf(s.student)} with {nameOf(s.coach)}
          </p>
        ))}
        {!data.totalDocs && <p>No sessions scheduled</p>}
        <Link prefetch={false} href="/admin/collections/one-on-one-sessions">
          All sessions ↗
        </Link>
      </article>
    )
  }
  async function overview() {
    const [s, c, i, f, activity] = await Promise.all([
      db.count({ ...access, collection: 'users', where: students }),
      db.count({ ...access, collection: 'users', where: coaches }),
      db.count({ ...access, collection: 'contact', where: unread }),
      db.find({
        ...access,
        collection: 'academy-fees',
        depth: 0,
        pagination: false,
        select: { amount: true, currency: true, status: true },
      }),
      db.find({
        ...access,
        collection: 'contact',
        sort: '-updatedAt',
        limit: 4,
        depth: 0,
        select: { subject: true, read: true },
      }),
    ])
    const due = f.docs.filter((x) => x.status === 'outstanding')
    const cards = [
      ['Students', s.totalDocs, 'students', GraduationCap],
      ['Coaches', c.totalDocs, 'coaches', Users],
      ['Unread inquiries', i.totalDocs, 'inquiries?filter=unread', Mail],
      ['Outstanding fees', due.length, 'fees?filter=outstanding', Wallet],
    ] as const
    const periods = await Promise.all(
      [30, 7, 1].map(
        async (days) =>
          [
            'Last ' + days + (days === 1 ? ' day' : ' days'),
            (
              await db.count({
                ...access,
                collection: 'users',
                where: {
                  and: [
                    students,
                    {
                      createdAt: {
                        greater_than_equal: new Date(Date.now() - days * 86400000).toISOString(),
                      },
                    },
                  ],
                },
              })
            ).totalDocs,
            base + '/students?filter=' + days,
          ] as [string, number, string],
      ),
    )
    return (
      <>
        <div className="metrics">
          {cards.map(([title, count, path, Icon]) => (
            <a key={title} href={base + '/' + path}>
              <span className="mg-stat">
                <Icon size={19} />
                {title}
                <ArrowUpRight size={16} />
              </span>
              <b>{count}</b>
            </a>
          ))}
        </div>
        <div className="gridmg">
          <article>
            <h2>Fee collections · All time</h2>
            {f.docs.length === 0 && <p>No fees recorded yet.</p>}
            {['INR', 'USD'].map((currency) => {
              if (!f.docs.some((fee) => fee.currency === currency)) return null
              const sum = (status: string) =>
                f.docs.reduce(
                  (n, x) =>
                    x.currency === currency && x.status === status
                      ? n + Math.round(x.amount * 100)
                      : n,
                  0,
                ) / 100
              const paid = sum('paid'),
                balance = sum('outstanding')
              return (
                <div key={currency}>
                  <a href={base + '/fees?filter=paid'}>{money(paid, currency)} collected</a>
                  <meter
                    aria-label={currency + ' collected'}
                    min={0}
                    max={paid + balance || 1}
                    value={paid}
                  />
                  <p>{money(balance, currency)} outstanding</p>
                </div>
              )
            })}
          </article>
          {chart('New students', periods)}
          {await attendance()}
          {await schedule()}
          <article>
            <h2>Recent inquiry activity</h2>
            {activity.docs.map((x) => (
              <p key={x.id}>
                <a href={base + '/inquiries?id=' + x.id}>{x.subject}</a> ·{' '}
                {x.read ? 'Reviewed' : 'New'}
              </p>
            ))}
            {!activity.totalDocs && 'No inquiries yet'}
          </article>
          <article>
            <h2>Quick actions</h2>
            <div className="tools">
              {Object.entries({ branches: 'Branches', batches: 'Batches', ...tools }).map(
                ([path, label]) => (
                  <a href={base + '/' + path} key={path}>
                    {label}
                  </a>
                ),
              )}
            </div>
          </article>
        </div>
      </>
    )
  }
  async function people() {
    const coach = section === 'coaches'
    const where: Where[] = [coach ? coaches : students]
    if (!id && q) where.push({ or: [{ name: { like: q } }, { email: { like: q } }] })
    if (!id && !coach && ['1', '7', '30'].includes(filter))
      where.push({
        createdAt: {
          greater_than_equal: new Date(Date.now() - Number(filter) * 86400000).toISOString(),
        },
      })
    else if (!id && !coach && filter) where.push({ plan: { equals: filter } })
    if (id && !/^[a-f0-9]{24}$/.test(id)) notFound()
    if (id) where.push({ id: { equals: id } })
    const data = await db.find({
      ...opts,
      page: id ? 1 : page,
      collection: 'users',
      depth: 0,
      where: { and: where },
      sort: '-createdAt',
      select: {
        name: true,
        email: true,
        chessProfile: true,
        trainingGroup: true,
        plan: true,
        isPremium: true,
        academyEnrollmentStatus: true,
        updatedAt: true,
        subscriptionExpiresAt: true,
      },
    })
    const person = data.docs[0]
    if (id && person) {
      const batches = await db.find({
        ...access,
        collection: 'batches',
        where: { [coach ? 'coaches' : 'students']: { equals: id } },
        depth: 1,
        pagination: false,
      })
      return (
        <>
          <a href={base + '/' + section}>← Back to directory</a>
          <article>
            <h2>{person.name}</h2>
            {person.email}
            {!coach && (
              <p>
                Membership · {person.plan || 'none'} · {studentMembership(person, new Date())}{' '}
                {person.subscriptionExpiresAt && time(person.subscriptionExpiresAt)}
              </p>
            )}
            {batches.docs.map((b) => (
              <p key={b.id}>
                <a href={base + '/batches?id=' + b.id}>{b.name}</a> ·{' '}
                {coach ? b.students?.map(nameOf).join(', ') : b.coaches?.map(nameOf).join(', ')}
              </p>
            ))}
            <details>
              <summary>Edit profile</summary>
              <Action operation="profile" id={id} version={person.updatedAt} label="Save profile">
                <label>
                  Name
                  <input required name="name" defaultValue={person.name || ''} maxLength={120} />
                </label>
                <label>
                  Email
                  <input type="email" required name="email" defaultValue={person.email} />
                </label>
                {!coach && <>
                  <label>Training groups (comma separated)<input name="groups" defaultValue={person.trainingGroup?.join(', ')} /></label>
                  <label>Date of birth<input type="date" name="birthDate" defaultValue={person.chessProfile?.birthDate?.slice(0,10)} /></label>
                  <label>Age group<input name="ageGroup" maxLength={30} defaultValue={person.chessProfile?.ageGroup ?? ''} /></label>
                  <label>Rating (leave blank if unrated)<input type="number" min={1} max={9999} name="rating" defaultValue={person.chessProfile?.rating ?? ''} /></label>
                  <label>Rating source<input name="source" maxLength={60} defaultValue={person.chessProfile?.source ?? ''} /></label>
                </>}
              </Action>
            </details>
            <details>
              <summary>Change password</summary>
              <Action operation="password" id={id} version={person.updatedAt} label="Change password">
                <p>Use at least 12 characters. This signs the user out of existing sessions.</p>
                <label>New password<input type="password" autoComplete="new-password" name="password" required minLength={12} maxLength={128} /></label>
                <label>Confirm password<input type="password" autoComplete="new-password" name="confirmPassword" required minLength={12} maxLength={128} /></label>
              </Action>
            </details>
            <a href={base + '/batches'}>Manage batch assignments</a>
          </article>
          {coach ? await schedule(id) : await fees(id)}
        </>
      )
    }
    if (id) notFound()
    return (
      <>
        {search(
          coach ? [] : ['beginner', 'intermediate', 'advanced', 'none', '1', '7', '30'],
          'Name or email',
        )}
        {data.docs.map((x) => (
          <article className="line" key={x.id}>
            <div>
              <a href={link({ id: x.id })}>{x.name || x.email}</a>
              <p>{x.email}</p>
            </div>
            {!coach && <small>{x.plan || 'Free'}</small>}
            <a href={link({ id: x.id })}>View profile →</a>
          </article>
        ))}
        {footer(data)}
      </>
    )
  }

  async function fees(student?: string) {
    const where: Where = student ? { student: { equals: student } } : {}
    if (!student) {
      if (q) where.title = { like: q }
      if (filter === 'overdue') {
        where.status = { equals: 'outstanding' }
        where.dueOn = { less_than: today }
      } else if (filter) where.status = { equals: filter }
    }
    const data = await db.find({ ...opts, collection: 'academy-fees', where, sort: '-createdAt' })
    return (
      <>
        <h2>Fee history</h2>
        {student ? (
          <details>
            <summary>Create fee</summary>
            <Action operation="create" id={student} label="Save fee">
              <label>
                Title
                <input required name="title" maxLength={120} />
              </label>
              <label>
                Amount
                <input type="number" min=".01" max="1000000" step=".01" required name="amount" />
              </label>
              <label>
                Currency
                <select name="currency">
                  <option>INR</option>
                  <option>USD</option>
                </select>
              </label>
              <label>
                Due date
                <input type="date" required name="dueOn" defaultValue={today} />
              </label>
            </Action>
          </details>
        ) : (
          <>
            <a href={base + '/students'}>Select a student to create a fee →</a>
            {search(['outstanding', 'overdue', 'paid', 'waived'], 'Fee title')}
            {[...new Set(data.docs.map((fee) => fee.currency))].map((currency) => {
              const rows = data.docs.filter((fee) => fee.currency === currency)
              const total = (items: AcademyFee[]) =>
                money(
                  items.reduce((sum, item) => sum + Math.round(item.amount * 100), 0) / 100,
                  currency,
                )
              const open = rows.filter((fee) => fee.status === 'outstanding')
              return (
                <div key={currency}>
                  <p>
                    {data.totalPages > 1 ? 'This page only' : 'Matching fees'} · {currency} ·{' '}
                    {rows.length} {rows.length === 1 ? 'record' : 'records'}
                  </p>
                  <dl className="metrics fee-totals">
                    <div>
                      <dt>Billed</dt>
                      <dd>{total(rows)}</dd>
                    </div>
                    <div>
                      <dt>Collected</dt>
                      <dd>{total(rows.filter((fee) => fee.status === 'paid'))}</dd>
                    </div>
                    <div>
                      <dt>Outstanding</dt>
                      <dd>{total(open)}</dd>
                    </div>
                    <div>
                      <dt>Of which overdue</dt>
                      <dd>{total(open.filter((fee) => fee.dueOn < today))}</dd>
                    </div>
                  </dl>
                </div>
              )
            })}
          </>
        )}
        {data.docs.map((x) => (
          <Fee key={x.id} fee={x} />
        ))}
        {footer(data)}
      </>
    )
  }
  async function inquiries() {
    const where: Where = id ? { id: { equals: id } } : {}
    if (q) where.or = [{ subject: { like: q } }, { name: { like: q } }, { email: { like: q } }]
    if (filter) where.read = filter === 'unread' ? unread.read : { equals: true }
    const data = await db.find({ ...opts, collection: 'contact', where, sort: '-createdAt' })
    return (
      <>
        {search(['unread', 'reviewed'], 'Sender or subject')}
        {data.docs.map((x) => (
          <article key={x.id}>
            <small>{x.read ? 'Reviewed' : 'Unread'}</small>
            <h2>{x.subject}</h2>
            <p>
              {x.name} · {x.email}
            </p>
            <p className="whitespace-pre-wrap">{x.message}</p>
            {!x.read && <Action operation="review" label="Mark reviewed" id={x.id} />}
          </article>
        ))}
        {footer(data)}
      </>
    )
  }
  async function records() {
    const [recent, leave, data] = await Promise.all([
      db.find({
        ...access,
        collection: 'attendance-sessions',
        sort: '-sessionDate',
        limit: 5,
        depth: 1,
      }),
      db.find({
        ...access,
        collection: 'attendance-leave-requests',
        sort: '-createdAt',
        limit: 5,
        depth: 1,
      }),
      db.find({
        ...opts,
        collection: 'attendance-records',
        sort: '-sessionDate',
        where: filter ? { status: { equals: filter } } : {},
      }),
    ])
    return (
      <>
        <div className="gridmg">
          {await attendance()}
          <article>
            <h2>Recent sessions</h2>
            {recent.docs.map((x) => (
              <p key={x.id}>
                {x.sessionDate.slice(0, 10)} · {nameOf(x.batch)} · {x.topic}
              </p>
            ))}
            <Link prefetch={false} href="/admin/collections/attendance-sessions">
              Manage sessions ↗
            </Link>
          </article>
          <article>
            <h2>Leave requests · {leave.totalDocs}</h2>
            {leave.docs.map((x) => (
              <p key={x.id}>
                {x.date} · {nameOf(x.student)} · {x.reason}
              </p>
            ))}
            <Link prefetch={false} href="/admin/collections/attendance-leave-requests">
              Review requests ↗
            </Link>
          </article>
        </div>
        <a href={base + '/attendance'}>All records</a>
        {data.docs.map((x) => (
          <article className="line" key={x.id}>
            <strong>{nameOf(x.student)}</strong>
            {x.sessionDate?.slice(0, 10)}
            <small>{x.status}</small>
          </article>
        ))}
        {footer(data)}
      </>
    )
  }
  return (
    <section>
      <div>
        <h1>{titles[section as keyof typeof titles]}</h1>
        <p>{descriptions[section as keyof typeof descriptions]}</p>
      </div>
      {section === 'branches' || section === 'batches' ? (
        <Directory preferredBranch={val('branch')} kind={section} id={id} q={q} page={page} />
      ) : section === 'overview' ? (
        await overview()
      ) : section === 'fees' ? (
        await fees()
      ) : section === 'inquiries' ? (
        await inquiries()
      ) : section === 'attendance' ? (
        await records()
      ) : section === 'account' ? (
        <article>
          <h2>{user.name}</h2>
          <p>{user.email} · Administrator</p>
          <Link prefetch={false} href="/admin/account">
            Manage account ↗
          </Link>
        </article>
      ) : (
        await people()
      )}
    </section>
  )
}
