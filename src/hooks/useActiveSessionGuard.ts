'use client'

import { useCallback, useEffect, useRef } from 'react'

export function useActiveSessionGuard(active: boolean) {
  const internalReload = useRef(false)

  useEffect(() => {
    if (!active) return
    function warn(event: BeforeUnloadEvent) {
      if (internalReload.current) return
      event.preventDefault()
      event.returnValue = true
    }
    function blockRefresh(event: KeyboardEvent) {
      if (
        event.key === 'F5' ||
        ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'r')
      ) {
        event.preventDefault()
      }
    }
    window.addEventListener('beforeunload', warn)
    window.addEventListener('keydown', blockRefresh, true)
    return () => {
      window.removeEventListener('beforeunload', warn)
      window.removeEventListener('keydown', blockRefresh, true)
    }
  }, [active])

  return useCallback(() => {
    internalReload.current = true
    window.location.reload()
  }, [])
}
