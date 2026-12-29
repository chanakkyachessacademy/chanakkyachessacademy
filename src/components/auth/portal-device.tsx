'use client'

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { LocalIdentity } from '@/lib/db/portal'

const PortalDeviceContext = createContext<LocalIdentity | null>(null)

export function PortalDeviceProvider({ owner, portal, children }: LocalIdentity & { children: ReactNode }) {
  const identity = useMemo(() => ({ owner, portal }), [owner, portal])
  const [signedOut, setSignedOut] = useState(false)

  useEffect(() => {
    if (!('BroadcastChannel' in window)) return
    const channel = new BroadcastChannel('academy-device-session')
    channel.onmessage = event => {
      const message = event.data
      const logout = message === owner
      const accountChanged = message?.type === 'sign-in' && message.owner !== owner
      if (logout || accountChanged) {
        setSignedOut(true)
        window.location.replace(portal === 'coach' ? '/coach/sign-in' : '/login')
      }
    }
    return () => channel.close()
  }, [owner, portal])

  return <PortalDeviceContext.Provider value={identity}>{signedOut ? null : children}</PortalDeviceContext.Provider>
}

export const usePortalDevice = () => useContext(PortalDeviceContext)
