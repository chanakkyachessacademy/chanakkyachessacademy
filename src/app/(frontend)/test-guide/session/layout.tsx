import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'

export const dynamic = 'force-dynamic'

export default function GuidedSessionLayout({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV !== 'development') notFound()
  const fixtures =
    process.env.NODE_ENV === 'development'
      ? [
          process.env.QA_MAIL_CAPTURE === '1' && 'MAIL_CAPTURE',
          process.env.QA_DISPOSABLE_DATA === '1' && 'DISPOSABLE_DATA',
          process.env.QA_CLIENT_DEMO === '1' && process.env.QA_DISPOSABLE_DATA === '1' && 'CLIENT_DEMO',
          process.env.QA_OFFLINE_AI === '1' && 'OFFLINE_AI',
          (process.env.QA_LOCAL_AI === '1' || process.env.QA_HOSTED_AI === '1') && process.env.QA_DISPOSABLE_DATA === '1' && 'QA_AI_MODEL',
          process.env.QA_EXTENDED_ACADEMY === '1' && process.env.QA_DISPOSABLE_DATA === '1' && 'EXTENDED_ACADEMY',
          process.env.QA_HOSTED_STRIPE === '1' && process.env.QA_DISPOSABLE_DATA === '1' && 'HOSTED_STRIPE',
        ].filter(Boolean)
      : []

  return (
    <div data-testid="qa-environment" data-fixtures={fixtures.join(' ')}>
      {children}
    </div>
  )
}
