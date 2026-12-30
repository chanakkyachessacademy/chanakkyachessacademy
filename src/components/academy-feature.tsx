'use client'

import Image from 'next/image'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  X,
  MessageCircle,
  CheckCircle2,
} from 'lucide-react'
import { academyConfig } from '@/config/academy.config'
import styles from './academy.module.css'

import { photos } from './academy-gallery'
type Slide = { src: string; name: string; detail: string }
const originals = photos
  .filter(({ id }) => id >= 5 && (id < 72 || id > 77))
  .map(({ id, caption }) => {
    const [name, detail] = caption.split(' · ')
    return { src: '/academy/' + id + '.webp', name, detail: detail || 'Student achievement' }
  })

export function StudentSpotlight({ uploads }: { uploads: Slide[] }) {
  const [slides, setSlides] = useState(originals)
  useEffect(() => {
    const deck = Array.from(
      new Map([...uploads, ...originals].map((row) => [row.src, row])).values(),
    )
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[deck[i], deck[j]] = [deck[j], deck[i]]
    }
    setSlides(deck)
  }, [uploads])
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [hover, setHover] = useState(false)
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setPlaying(!media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  useEffect(() => {
    if (!playing || hover) return
    const timer = setInterval(() => setIndex((i) => (i + 1) % slides.length), 8000)
    return () => clearInterval(timer)
  }, [playing, hover, slides.length])
  const { src, name, detail } = slides[index] || slides[0]
  function move(step: number) {
    setPlaying(false)
    setIndex((i) => (i + step + slides.length) % slides.length)
  }
  return (
    <div
      className={styles.spotlight}
      role="region"
      aria-label="Student spotlight"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <div className={styles.frame}>
        <Image
          key={src}
          alt={name}
          fill
          unoptimized
          priority={index === 0}
          className={styles.slide}
          style={{ objectFit: 'contain' }}
          src={src}
        />
        <div className={styles.shade} />
        <button
          className={styles.pause}
          type="button"
          aria-label={playing ? 'Pause slideshow' : 'Play slideshow'}
          onClick={() => setPlaying(!playing)}
        >
          {playing ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <div className={styles.caption}>
          <div>
            <strong>{name}</strong>
            <span>{detail}</span>
          </div>
          <div className={styles.controls}>
            <button aria-label="Previous student" onClick={() => move(-1)}>
              <ChevronLeft size={18} />
            </button>
            <button aria-label="Next student" onClick={() => move(1)}>
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>
      <Image
        src="/images/3d/3d-king.webp"
        width={190}
        height={190}
        unoptimized
        alt=""
        className={styles.king}
      />
    </div>
  )
}

const followUp =
  'https://wa.me/' +
  academyConfig.contact.whatsapp +
  '?text=' +
  encodeURIComponent(
    'Hello Chanakkya Chess Academy, I submitted a trial enquiry. Could you please confirm the available class timings?',
  )

export function TrialRequest({ branches }: { branches: string[] }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [mode, setMode] = useState('')
  const [status, setStatus] = useState<'ready' | 'saving' | 'saved' | 'error'>('ready')
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (status === 'saving') return
    const data = new FormData(e.currentTarget)
    const value = (key: string) => String(data.get(key) ?? '').trim()
    setStatus('saving')
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: value('parent'),
          email: value('email'),
          subject: 'Trial enquiry · ' + mode,
          message: [
            'Parent phone: ' + value('phone'),
            'Student: ' + value('student'),
            'Age: ' + value('age'),
            'Level: ' + value('level'),
            'Format: ' + mode,
            mode === 'In person' ? 'Branch: ' + value('branch') : '',
          ]
            .filter(Boolean)
            .join('\n'),
        }),
      })
      if (!res.ok || !(await res.json()).doc?.id) throw Error()
      setStatus('saved')
    } catch {
      setStatus('error')
    }
  }
  return (
    <>
      <button className={styles.cta} onClick={() => dialog.current?.showModal()}>
        Request a trial <ArrowRight size={18} />
      </button>
      <dialog ref={dialog} aria-labelledby="trial-title" className={styles.dialog}>
        <div className="flex items-center justify-between gap-3">
          <h2 id="trial-title" className="text-2xl font-semibold">
            {status === 'saved' ? 'Enquiry received' : 'Request a trial class'}
          </h2>
          <button
            aria-label="Close trial form"
            className="p-2"
            onClick={() => dialog.current?.close()}
          >
            <X size={22} />
          </button>
        </div>
        {status === 'saved' ? (
          <div role="status" className="space-y-5 py-6">
            <CheckCircle2 className="text-primary" size={36} />
            <p>The academy will contact you to arrange a time. Your class is not booked yet.</p>
            <a className={styles.cta} target="_blank" rel="noopener noreferrer" href={followUp}>
              <MessageCircle size={18} />
              Continue on WhatsApp
            </a>
          </div>
        ) : (
          <form className={styles.form} onSubmit={submit}>
            <p>
              Tell us about your child so the team can suggest a suitable class. All fields are
              required.
            </p>
            <label>
              Parent name
              <input name="parent" autoComplete="name" required pattern=".*\S.*" maxLength={80} />
            </label>
            <label>
              Phone or WhatsApp
              <input
                name="phone"
                type="tel"
                autoComplete="tel"
                required
                pattern="(?=(?:\D*\d){7,15}\D*$)[+0-9 \(\)\-]{7,24}"
                title="Enter a phone number with country code"
              />
            </label>
            <label className="col-span-full">
              Parent email
              <input name="email" type="email" autoComplete="email" required maxLength={150} />
            </label>
            <label>
              Child’s first name
              <input name="student" required pattern=".*\S.*" maxLength={60} />
            </label>
            <label>
              Age
              <input name="age" type="number" min="1" max="99" required />
            </label>
            <label>
              Chess level
              <select required name="level" defaultValue="">
                <option disabled value="">
                  Select level
                </option>
                {['Beginner', 'Intermediate', 'Advanced', 'Unsure'].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Class format
              <select required name="mode" value={mode} onChange={(e) => setMode(e.target.value)}>
                <option disabled value="">
                  Select format
                </option>
                <option>Online</option>
                <option>In person</option>
              </select>
            </label>
            {mode === 'In person' && (
              <label className="col-span-full">
                Preferred branch
                <select name="branch" required defaultValue="">
                  <option value="" disabled>
                    Choose a branch
                  </option>
                  {branches.map((b) => (
                    <option key={b}>{b}</option>
                  ))}
                </select>
              </label>
            )}
            {status === 'error' && (
              <p role="alert">
                We couldn’t confirm your request. Please check your details or call{' '}
                {academyConfig.contact.phone}.
              </p>
            )}
            <button className={styles.cta + ' col-span-full'} disabled={status === 'saving'}>
              {status === 'saving' ? 'Sending…' : 'Send trial request'}
            </button>
          </form>
        )}
      </dialog>
    </>
  )
}
