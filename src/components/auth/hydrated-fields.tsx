'use client'

import { useSyncExternalStore, type ReactNode } from 'react'

const subscribe = () => () => {}
const clientSnapshot = () => true
const serverSnapshot = () => false

export function HydratedFields({ children }: { children: ReactNode }) {
  const ready = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot)
  return <fieldset disabled={!ready} className="min-w-0">
    <noscript>Enable JavaScript to submit this form.</noscript>
    {children}
  </fieldset>
}
