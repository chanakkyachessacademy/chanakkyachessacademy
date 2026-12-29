'use client'

// ============================================================================
// WebAudio Chess Sound Engine (Zero-Latency Synthetic Audio)
// Generates realistic wooden knock, capture, check chime, and victory arpeggios
// without requiring external asset downloads.
// ============================================================================

let audioContext: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!audioContext) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (AudioCtx) {
      audioContext = new AudioCtx()
    }
  }
  if (audioContext && audioContext.state === 'suspended') {
    audioContext.resume().catch(() => {})
  }
  return audioContext
}

const SOUND_STORAGE_KEY = 'madurai_chess_sound_enabled'

export function isSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true
  const saved = localStorage.getItem(SOUND_STORAGE_KEY)
  return saved === null ? true : saved === 'true'
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(SOUND_STORAGE_KEY, String(enabled))
  window.dispatchEvent(new CustomEvent('chess-sound-toggle', { detail: { enabled } }))
}

/**
 * Mobile tactile haptic vibration feedback
 */
export function triggerHaptic(pattern: number | number[] = 15): void {
  if (typeof window !== 'undefined' && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(pattern)
    } catch {
      // Haptics not allowed without user gesture or unsupported
    }
  }
}

/**
 * Standard move sound: crisp, woody click (40ms envelope)
 */
export function playMoveSound(): void {
  triggerHaptic(12)
  if (!isSoundEnabled()) return
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = 'triangle'
  osc.frequency.setValueAtTime(500, now)
  osc.frequency.exponentialRampToValueAtTime(140, now + 0.04)

  gain.gain.setValueAtTime(0.4, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04)

  osc.connect(gain)
  gain.connect(ctx.destination)

  osc.start(now)
  osc.stop(now + 0.05)
}

/**
 * Capture sound: deeper, resonant piece contact (60ms envelope)
 */
export function playCaptureSound(): void {
  triggerHaptic([18, 25, 20])
  if (!isSoundEnabled()) return
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime

  // Oscillator 1: Primary impact
  const osc1 = ctx.createOscillator()
  const gain1 = ctx.createGain()
  osc1.type = 'sine'
  osc1.frequency.setValueAtTime(320, now)
  osc1.frequency.exponentialRampToValueAtTime(90, now + 0.07)

  gain1.gain.setValueAtTime(0.5, now)
  gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.07)

  osc1.connect(gain1)
  gain1.connect(ctx.destination)
  osc1.start(now)
  osc1.stop(now + 0.08)

  // Oscillator 2: High wood snap click
  const osc2 = ctx.createOscillator()
  const gain2 = ctx.createGain()
  osc2.type = 'triangle'
  osc2.frequency.setValueAtTime(800, now)
  osc2.frequency.exponentialRampToValueAtTime(200, now + 0.03)

  gain2.gain.setValueAtTime(0.3, now)
  gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.03)

  osc2.connect(gain2)
  gain2.connect(ctx.destination)
  osc2.start(now)
  osc2.stop(now + 0.04)
}

/**
 * Check warning sound: crisp, harmonic dual ping
 */
export function playCheckSound(): void {
  triggerHaptic([25, 35, 25])
  if (!isSoundEnabled()) return
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  const freqs = [660, 880]

  freqs.forEach((freq) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, now)

    gain.gain.setValueAtTime(0.25, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.start(now)
    osc.stop(now + 0.2)
  })
}

/**
 * Puzzle victory fanfare: rapid ascending major arpeggio (C5 -> E5 -> G5 -> C6)
 */
export function playSuccessSound(): void {
  if (!isSoundEnabled()) return
  const ctx = getAudioContext()
  if (!ctx) return

  const notes = [523.25, 659.25, 783.99, 1046.5] // C5, E5, G5, C6
  const start = ctx.currentTime

  notes.forEach((freq, idx) => {
    const noteTime = start + idx * 0.07
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, noteTime)

    gain.gain.setValueAtTime(0.25, noteTime)
    gain.gain.exponentialRampToValueAtTime(0.001, noteTime + 0.22)

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.start(noteTime)
    osc.stop(noteTime + 0.25)
  })
}

/**
 * Puzzle mistake / blunder sound: gentle descending buzz
 */
export function playFailSound(): void {
  if (!isSoundEnabled()) return
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(220, now)
  osc.frequency.linearRampToValueAtTime(140, now + 0.18)

  gain.gain.setValueAtTime(0.2, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)

  osc.connect(gain)
  gain.connect(ctx.destination)

  osc.start(now)
  osc.stop(now + 0.2)
}
