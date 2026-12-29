import Link from 'next/link'
import type { AdminViewServerProps } from 'payload'
import { plans } from '@/lib/plans'
import { studentMembershipReport } from '@/lib/academy/student-memberships'
import styles from './student-memberships.module.css'


const memberships = { active: 'Active plan', expired: 'Expired plan', free: 'Free', discontinued: 'Discontinued' } as const
const feeFilters = { paid: 'Has paid fees', outstanding: 'Has outstanding fees', overdue: 'Has overdue fees' } as const
const fields = ['q', 'membership', 'fee', 'plan'] as const
const pageSize = 25
const money = (amount: number, currency: string) => new Intl.NumberFormat('en-IN', { style: 'currency', currency }).format(amount)
const date = (iso: string) => new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' }).format(new Date(iso))

export async function StudentMemberships({ req, query, management = false }: { management?: boolean; req: AdminViewServerProps['initPageResult']['req']; query: AdminViewServerProps['searchParams'] }) {
  const reportPath = management ? '/management/student-memberships' : '/admin/student-memberships'
  const values = Object.fromEntries(fields.map(key => [key, typeof query?.[key] === 'string' ? query[key].trim() : ''])) as Record<(typeof fields)[number], string>
  values.q = values.q.slice(0, 120)
  if (!Object.hasOwn(memberships, values.membership)) values.membership = ''
  if (!Object.hasOwn(feeFilters, values.fee)) values.fee = ''
  if (values.plan !== 'none' && !plans.some(plan => plan.id === values.plan)) values.plan = ''
  function href(overrides: Record<string, string> = {}) {
    const params = new URLSearchParams(Object.entries({ ...values, ...overrides }).filter(([, value]) => value))
    return reportPath + (params.size ? '?' + params.toString() : '')
  }

  const rows = await studentMembershipReport(req, values.q)
  const cards = [
    { label: 'All students', changes: { membership: '', fee: '', plan: '' }, count: rows.length },
    { label: 'Paid academy fees', changes: { membership: '', fee: 'paid', plan: '' }, count: rows.filter(row => row.paidFees).length },
    { label: 'Outstanding fees', changes: { membership: '', fee: 'outstanding', plan: '' }, count: rows.filter(row => row.outstanding).length },
    { label: 'Free students', changes: { membership: 'free', fee: '', plan: '' }, count: rows.filter(row => row.membership === 'free').length },
    { label: 'Discontinued', changes: { membership: 'discontinued', fee: '', plan: '' }, count: rows.filter(row => row.membership === 'discontinued').length },
  ]
  const filtered = rows.filter(row =>
    (!values.membership || row.membership === values.membership) &&
    (!values.plan || (row.student.plan || 'none') === values.plan) &&
    (!values.fee || (values.fee === 'paid' ? row.paidFees : values.fee === 'overdue' ? row.overdue : row.outstanding)),
  )
  const lastPage = Math.max(1, Math.ceil(filtered.length / pageSize))
  const requested = typeof query?.page === 'string' && /^\d+$/.test(query.page) ? Number(query.page) : 1
  const page = Math.min(lastPage, Math.max(1, requested))
  const start = (page - 1) * pageSize

  return (
    <section className={styles.page} aria-labelledby="student-memberships-title">
      <header>
        <h1 id="student-memberships-title">Student Memberships &amp; Fees</h1>
        <p>See each student’s plan and fee records. Students with older paid fees can still have an outstanding balance.</p>
      </header>
      <nav aria-label="Student report shortcuts" className={styles.cards}>
        {cards.map(({ label, changes, count }) => (
          <a key={label} href={href(changes)} aria-current={Object.entries(changes).every(([key, value]) => values[key as keyof typeof values] === value) ? 'true' : undefined}>
            <strong>{count}</strong><span>{label}</span>
          </a>
        ))}
      </nav>
      <form action={reportPath} method="get" className={styles.filters} role="search" aria-label="Filter students">
        <div><label htmlFor="student-report-search">Student search</label><input id="student-report-search" name="q" type="search" defaultValue={values.q} placeholder="Name or email" maxLength={120} /></div>
        <div><label htmlFor="student-report-membership">Membership</label><select id="student-report-membership" name="membership" defaultValue={values.membership}><option value="">All statuses</option>
          {Object.entries(memberships).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></div>
        <div><label htmlFor="student-report-plan">Plan</label><select id="student-report-plan" name="plan" defaultValue={values.plan}><option value="">All plans</option><option value="none">No plan</option>
          {plans.map(plan => <option key={plan.id} value={plan.id}>{plan.name}</option>)}
        </select></div>
        <div><label htmlFor="student-report-fees">Academy fees</label><select id="student-report-fees" name="fee" defaultValue={values.fee}><option value="">All fee statuses</option>
          {Object.entries(feeFilters).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></div>
        <button type="submit">Apply filters</button>
        <Link href={reportPath}>Clear filters</Link>
      </form>
      {filtered.length ? (
        <>
          <p id="student-memberships-count">Showing {start + 1}–{Math.min(start + pageSize, filtered.length)} of {filtered.length} students</p>
          <div className={styles.results} role="region" aria-label="Student memberships and fees results" tabIndex={0}>
            <table aria-describedby="student-memberships-count">
              <thead><tr>{['Student', 'Plan and status', 'Academy fees', 'Latest membership payment'].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
              <tbody>
                {filtered.slice(start, start + pageSize).map(({ student, membership, paidFees, outstanding, overdue, lastFee, lastMembershipPayment }) => (
                  <tr key={student.id}>
                    <th scope="row"><Link href={management ? '/management/students?id=' + student.id : `/admin/collections/users/${student.id}`}>{student.name || student.email}</Link>{student.name && <small>{student.email}</small>}</th>
                    <td><strong>{plans.find(plan => plan.id === student.plan)?.name || (student.isPremium ? 'Premium access' : 'No plan')}</strong>
                      <span className={styles.badge} data-status={membership}>{memberships[membership]}</span>
                      {student.subscriptionExpiresAt && <small>{membership === 'expired' ? 'Expired' : 'Plan expiry'} {date(student.subscriptionExpiresAt)}</small>}
                    </td>
                    <td><span>{paidFees || outstanding ? `${paidFees} paid · ${outstanding} outstanding` : 'No paid or outstanding fees'}</span>
                      {overdue > 0 && <small className={styles.overdue}>{overdue} overdue</small>}
                      {lastFee && <small><Link href={management ? '/management/students?id=' + student.id : `/admin/collections/academy-fees/${lastFee.id}`}>{lastFee.title} · {money(lastFee.amount, lastFee.currency)}</Link></small>}
                    </td>
                    <td>{lastMembershipPayment ? <>
                      <Link href={`/admin/collections/payments/${lastMembershipPayment.id}`}>{money(lastMembershipPayment.amount, lastMembershipPayment.currency)}</Link>
                      <small>{date(lastMembershipPayment.createdAt)}</small>
                    </> : <span>No successful payment recorded</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {lastPage > 1 && <nav className={styles.pages} aria-label="Student report pagination">
            {page > 1 && <Link href={href({ page: String(page - 1) })}>Previous page</Link>}
            <span>Page {page} of {lastPage}</span>
            {page < lastPage && <Link href={href({ page: String(page + 1) })}>Next page</Link>}
          </nav>}
        </>
      ) : <p className={styles.empty}>No students match these filters.</p>}
    </section>
  )
}
