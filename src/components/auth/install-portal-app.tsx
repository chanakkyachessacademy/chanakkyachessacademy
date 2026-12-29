'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import styles from './install-portal-app.module.css'

interface InstallPromptEvent extends Event {
  prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function InstallPortalApp({ title, compact = false }: { title: string; compact?: boolean }) {
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(false)
  const instructions = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    const displayMode = window.matchMedia('(display-mode: standalone)')
    const updateDisplayMode = () => {
      setInstalled(displayMode.matches || (navigator as Navigator & { standalone?: boolean }).standalone === true)
    }
    const capturePrompt = (event: Event) => {
      event.preventDefault()
      setPrompt(event as InstallPromptEvent)
    }
    const markInstalled = () => {
      setPrompt(null)
      setInstalled(true)
      instructions.current?.close()
    }

    window.addEventListener('beforeinstallprompt', capturePrompt)
    window.addEventListener('appinstalled', markInstalled)
    displayMode.addEventListener('change', updateDisplayMode)
    updateDisplayMode()
    return () => {
      window.removeEventListener('beforeinstallprompt', capturePrompt)
      window.removeEventListener('appinstalled', markInstalled)
      displayMode.removeEventListener('change', updateDisplayMode)
    }
  }, [])

  async function install() {
    if (!prompt) {
      instructions.current?.showModal()
      return
    }

    setPrompt(null)
    try {
      const { outcome } = await prompt.prompt()
      if (outcome === 'accepted') setInstalled(true)
    } catch {
      instructions.current?.showModal()
    }
  }

  if (installed) return null

  return (
    <>
      <button type="button" aria-label="Install app" className={styles.button} onClick={install}>
        <Download aria-hidden="true" size={16} />
        <span className={compact ? styles.compactLabel : undefined}>Install app</span>
      </button>
      <dialog ref={instructions} className={styles.dialog} aria-labelledby={titleId} aria-describedby={descriptionId}>
        <h2 id={titleId}>Install {title}</h2>
        <p id={descriptionId}>Open {title} from your home screen or app launcher.</p>
        <ul>
          <li>On Android, open Chrome’s menu, choose Install and create shortcut or Add to Home screen, then tap Install.</li>
          <li>On iPhone or iPad, open Safari’s Share menu and tap Add to Home Screen. Turn on Open as Web App if shown, then tap Add.</li>
          <li>On a computer, open Chrome or Edge’s menu and look for Install app or Install this site as an app.</li>
          <li>On a Mac, choose Add to Dock from Safari’s File menu.</li>
        </ul>
        <form method="dialog">
          <button type="submit" className={styles.button} onKeyDown={event => {
            // Close is the only interactive control in the installation help.
            if (event.key === 'Tab') event.preventDefault()
          }}>Close</button>
        </form>
      </dialog>
    </>
  )
}
