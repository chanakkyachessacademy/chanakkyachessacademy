'use client'

import { useSearchParams } from 'next/navigation'
import { portalAccessMessage } from '@/lib/portal'

export function PortalAccessNotice() {
  const params = useSearchParams()
  if (params.get('access') !== 'role') return null
  return <p role="status" className="mb-4 rounded-md border border-current/20 px-3 py-2">{portalAccessMessage}</p>
}
