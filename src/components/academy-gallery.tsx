'use client'

import styles from './academy.module.css'
import Link from 'next/link'
import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { Pause, Play, ChevronLeft, ChevronRight, X } from 'lucide-react'

type Photo = { id: string; src: string; thumbnail: string; caption: string }

export function GalleryView({ preview = false, photos }: { preview?: boolean; photos: Photo[] }) {
  const rail = useRef<HTMLDivElement>(null)
  function scroll(direction: number) {
    const el = rail.current
    if (el) el.scrollBy({ left: direction * ((el.firstElementChild?.clientWidth ?? 0) + 20) })
  }
  const [expanded, setExpanded] = useState(false)
  const [index, setIndex] = useState(0)
  const dialog = useRef<HTMLDialogElement>(null)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    const el = rail.current
    if (!preview || paused || photos.length < 2 || !el) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const timer = window.setInterval(() => {
      if (document.hidden || reduced.matches || dialog.current?.open ||
          el.matches(':hover, :focus-within') || el.scrollWidth <= el.clientWidth) return
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 2) el.scrollTo({ left: 0 })
      else scroll(1)
    }, 4500)
    return () => window.clearInterval(timer)
  }, [preview, paused, photos.length])
  const current = photos[index] || photos[0]
  if (!current) return null
  const move = (step: number) => setIndex((i) => (i + step + photos.length) % photos.length)
  return (
    <section id="achievements" className="container scroll-mt-20 py-16">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className={styles.eyebrow}>{preview ? 'Hall of champions' : 'Academy gallery'}</p>
          <h2 className={styles.heading}>
            {preview ? 'Student achievements' : 'Our players around the world'}
          </h2>
        </div>
        {preview ? (
          <div className="flex flex-wrap items-center gap-2">
            <Link className="mr-3 inline-flex min-h-11 items-center text-sm font-semibold hover:underline" href="/achievements">
              View all achievements →
            </Link>
            {photos.length > 1 && (
              <button className="rounded-full border p-2 hover:bg-muted motion-reduce:hidden"
                aria-label={paused ? 'Resume achievement slideshow' : 'Pause achievement slideshow'}
                onClick={() => setPaused(!paused)}>
                {paused ? <Play size={22} /> : <Pause size={22} />}
              </button>
            )}
            <button
              aria-label="Scroll highlights left"
              onClick={() => scroll(-1)}
              className="rounded-full border p-2 hover:bg-muted"
            >
              <ChevronLeft size={22} />
            </button>
            <button
              aria-label="Scroll highlights right"
              onClick={() => scroll(1)}
              className="rounded-full border p-2 hover:bg-muted"
            >
              <ChevronRight size={22} />
            </button>
          </div>
        ) : (
          <button
            className="rounded-full border px-5 py-2 font-semibold hover:bg-muted"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? 'Show highlights' : 'View all ' + photos.length + ' photos'}
          </button>
        )}
      </div>
      <div ref={rail} className={preview ? styles.rail : 'grid grid-cols-2 gap-4 md:grid-cols-4'}>
        {photos.slice(0, preview || expanded ? photos.length : 8).map(({ id, caption, thumbnail }, i) => (
          <button
            className="group flex flex-col text-left"
            key={id}
            onClick={() => {
              setIndex(i)
              dialog.current?.showModal()
            }}
          >
            <span className="relative block w-full aspect-[4/5] overflow-hidden rounded-2xl bg-muted">
              <Image
                unoptimized
                fill
                className="object-cover object-[center_24%] motion-safe:transition-transform motion-safe:group-hover:scale-105"
                src={thumbnail}
                alt={'Open photo ' + (i + 1)}
              />
            </span>
            <span className="mt-3 block font-semibold">{caption.split(' · ')[0]}</span>
            <span className="block text-sm text-muted-foreground">
              {caption.split(' · ').slice(1).join(' · ')}
            </span>
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        aria-label="Academy photographs"
        className="m-auto w-[94vw] max-w-4xl rounded-2xl bg-black text-white backdrop:bg-black/80"
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') move(-1)
          if (e.key === 'ArrowRight') move(1)
        }}
      >
        <button
          aria-label="Close gallery"
          className="absolute right-3 top-3 z-10 rounded-full bg-black/80 p-3"
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        <div className="relative h-[70dvh]">
          <Image
            unoptimized
            fill
            src={current.src}
            alt={current.caption}
            className="object-contain"
          />
        </div>
        <div className="flex items-center justify-between gap-2 p-3">
          <button aria-label="Previous photo" className="p-3" onClick={() => move(-1)}>
            <ChevronLeft />
          </button>
          <p aria-live="polite" className="text-center text-sm">
            {current.caption}
            <br />
            {index + 1} / {photos.length}
          </p>
          <button aria-label="Next photo" className="p-3" onClick={() => move(1)}>
            <ChevronRight />
          </button>
        </div>
      </dialog>
    </section>
  )
}
