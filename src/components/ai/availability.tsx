'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

const unavailable = { chat: false, puzzleHints: false }
const Availability = createContext(unavailable)
export const useAIAvailability = () => useContext(Availability)

export function AIAvailabilityProvider({ children }: { children: ReactNode }) {
  const [features, setFeatures] = useState(unavailable)
  useEffect(() => {
    let active = true
    fetch('/api/ai/availability')
      .then(async response => {
        if (response.ok) {
          const flags = await response.json()
          if (active) setFeatures({ chat: flags.chat === true, puzzleHints: flags.puzzleHints === true })
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])
  return <Availability.Provider value={features}>{children}</Availability.Provider>
}
