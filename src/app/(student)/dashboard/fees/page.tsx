import { getPayload } from 'payload'
import { AlertCircle, CheckCircle2, CreditCard, Receipt } from 'lucide-react'
import config from '@payload-config'
import { requirePortalUser } from '@/lib/auth/portal-access'
import { academyPaymentId } from '@/lib/academy/checkout'


import { Badge } from '@/components/ui/badge'
import { PortalEmptyState, PortalPageHeader } from '@/components/portal/portal-ui'

export const metadata = { title: 'Academy Fees' }

export default async function AcademyFeesPage({
  searchParams,
}: {
  searchParams: Promise<{ payment?: string }>
}) {
  const user = await requirePortalUser('student', '/dashboard/fees')
  const payload = await getPayload({ config })
  const { payment } = await searchParams
  const today = new Intl.DateTimeFormat('sv-SE', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    timeZone: 'Asia/Kolkata',
  }).format(new Date())

  const { docs } = await payload.find({
    collection: 'academy-fees',
    where: { student: { equals: user.id } },
    sort: '-dueOn',
    user,
    overrideAccess: false,
    depth: 0,
    pagination: false,
    select: { title: true, currency: true, amount: true, dueOn: true, status: true, manualPaymentMethod: true, manualPaymentRecordedAt: true },
  })

  const outstanding = docs.filter((d) => d.status === 'outstanding')
  const paid = docs.filter((d) => d.status !== 'outstanding')
  const paymentIdsByFee = new Map<string, string>()
  const settled = paid.filter(fee => fee.status === 'paid')
  if (settled.length) {
    // The order link is hidden from Students. Resolve it server-side only for their already authorized fees.
    const { docs: paidFees } = await payload.find({
      collection: 'academy-fees',
      where: { id: { in: settled.map(fee => fee.id) }, student: { equals: user.id }, settledOrder: { exists: true } },
      depth: 0,
      pagination: false,
      select: { settledOrder: true },
    })
    for (const fee of paidFees) {
      if (fee.settledOrder) paymentIdsByFee.set(fee.id, academyPaymentId(fee.settledOrder))
    }
  }
  const references = new Map<string, string>()
  const paymentIds = [...paymentIdsByFee.values()]
  if (paymentIds.length) {
    const { docs: payments } = await payload.find({
      collection: 'payments',
      where: { id: { in: paymentIds }, user: { equals: user.id }, status: { equals: 'successful' } },
      user,
      overrideAccess: false,
      depth: 0,
      pagination: false,
      select: { paymentId: true },
    })
    for (const payment of payments) {
      if (payment.paymentId) references.set(payment.id, payment.paymentId)
    }
  }
  const overdueCount = outstanding.filter((d) => d.dueOn < today).length

  const formatMoney = (amount: number, currency: string) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency }).format(amount)

  const outstandingByCurrency = new Map<string, number>()
  for (const item of outstanding) {
    outstandingByCurrency.set(
      item.currency,
      (outstandingByCurrency.get(item.currency) ?? 0) + item.amount,
    )
  }

  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="Academy fees"
        description="Arrange payment on WhatsApp or review completed receipts."
      />

      {payment === 'processing' && (
        <p
          role="status"
          className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm font-medium text-foreground"
        >
          Payment status updates automatically after checkout confirms it.
        </p>
      )}

      {docs.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-xs">
            <p className="text-xs font-medium text-muted-foreground">Outstanding Balance</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-foreground">
              {outstandingByCurrency.size === 0
                ? '₹0'
                : [...outstandingByCurrency]
                    .map(([curr, amt]) => formatMoney(amt, curr))
                    .join(' + ')}
            </p>
          </div>
          <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-xs">
            <p className="text-xs font-medium text-muted-foreground">Action Needed</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-foreground">
              {outstanding.length}
              {overdueCount > 0 && (
                <span className="ml-2 text-xs font-semibold text-rose-500">
                  ({overdueCount} overdue)
                </span>
              )}
            </p>
          </div>
          <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-xs">
            <p className="text-xs font-medium text-muted-foreground">Paid Receipts</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-500">
              {settled.length}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {!docs.length ? (
            <PortalEmptyState
              icon={CreditCard}
              title="No academy fee records yet"
              description="You're all caught up. Any batch tuition or tournament invoices assigned to your account will appear here."
            />
          ) : (
            <>
              {outstanding.length > 0 && (
                <section className="space-y-3">
                  <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-muted-foreground">
                    <AlertCircle aria-hidden="true" className="size-4 text-amber-500" />
                    Due &amp; Overdue ({outstanding.length})
                  </h2>
                  <ul className="space-y-3">
                    {outstanding.map(({ id, title, currency, amount, dueOn }) => {
                      const isOverdue = dueOn < today
                      return (
                        <li
                          key={id}
                          className="flex flex-wrap items-center justify-between gap-4 [overflow-wrap:anywhere] rounded-2xl border border-border/80 bg-card p-5 shadow-xs"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <h3 className="text-base font-bold text-foreground">{title}</h3>
                              <Badge
                                variant="outline"
                                className={
                                  isOverdue
                                    ? 'border-rose-500/30 bg-rose-500/10 text-[11px] font-semibold text-rose-600 dark:text-rose-400'
                                    : 'border-amber-500/30 bg-amber-500/10 text-[11px] font-semibold text-amber-600 dark:text-amber-400'
                                }
                              >
                                {isOverdue ? 'Overdue' : 'Due'}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">Due on {dueOn}</p>
                          </div>
                          <div className="flex flex-wrap items-center gap-4">
                            <span className="font-mono text-lg font-extrabold tabular-nums text-foreground">
                              {formatMoney(amount, currency)}
                            </span>
                            <a className="inline-flex min-h-11 items-center rounded-md px-2 underline focus-visible:outline-2 focus-visible:outline-offset-2" href="https://wa.me/919629223331?text=Please%20share%20fee%20payment%20details">Pay via WhatsApp</a>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              )}

              {paid.length > 0 && (
                <section className="space-y-3">
                  <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-muted-foreground">
                    <Receipt aria-hidden="true" className="size-4 text-emerald-500" />
                    Payment History ({paid.length})
                  </h2>
                  <ul className="divide-y divide-border/60 rounded-2xl border border-border/80 bg-card shadow-xs">
                    {paid.map(({ id, title, currency, amount, dueOn, status, manualPaymentMethod, manualPaymentRecordedAt }) => (
                      <li
                        key={id}
                        className="flex flex-wrap items-center justify-between gap-4 p-4 sm:px-5"
                      >
                        <div className="space-y-0.5">
                          <p className="text-sm font-semibold text-foreground">{title}</p>
                          <p className="text-xs text-muted-foreground">Due {dueOn}</p>
                          {status === 'paid' && manualPaymentRecordedAt && (
                            <p className="text-xs text-muted-foreground">{manualPaymentMethod} · Recorded {new Date(manualPaymentRecordedAt).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium' })}</p>
                          )}
                          {references.has(paymentIdsByFee.get(id) ?? '') && (
                            <p className="break-all text-xs text-muted-foreground">
                              Payment reference <span className="font-mono">{references.get(paymentIdsByFee.get(id) ?? '')}</span>
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-sm font-bold tabular-nums text-foreground">
                            {formatMoney(amount, currency)}
                          </span>
                          <Badge
                            variant="outline"
                            className="gap-1 border-emerald-500/30 bg-emerald-500/10 text-[11px] capitalize text-emerald-600 dark:text-emerald-400"
                          >
                            <CheckCircle2 aria-hidden="true" className="size-3" />
                            {status}
                          </Badge>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </div>

        <div className="lg:col-span-4">

        </div>
      </div>
    </div>
  )
}
