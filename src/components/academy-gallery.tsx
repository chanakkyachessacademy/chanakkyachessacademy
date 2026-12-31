'use client'

import styles from './academy.module.css'
import Link from 'next/link'
import Image from 'next/image'
import { useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'

const albums: [number, number, string][] = [
  [5, 5, 'Advith · USA'],
  [6, 17, 'Jananisree Lokeshkumar · Under-7 state and national player'],
  [18, 28, 'Ghazal Susan Shalu · Tournament highlights'],
  [29, 33, 'Ruthvik · Belgium'],
  [34, 39, 'Our players in Canada'],
  [40, 41, 'Chess community'],
  [42, 46, 'Suren · Chennai'],
  [47, 54, 'Sivadarhani · Tournament highlights'],
  [55, 63, 'Shubana · Qatar'],
  [64, 65, 'Tournament awards · Oman'],
  [66, 66, 'Sivakarthik · Qatar'],
  [67, 67, 'Avinash · Qatar'],
  [68, 68, 'Sivakarthik · Qatar'],
  [69, 69, 'Avinash · Qatar'],
  [70, 70, 'Viswabala · Kuwait'],
  [71, 71, 'Dharun · Canada'],
  [78, 83, 'Ruthvik · Belgium'],
  [84, 84, 'Adrena · USA'],
  [1, 1, 'Ananchaperumal Pavanasam · Head coach'],
  [72, 77, 'R. Vinodh · Senior coach'],
  [2, 3, 'Ganesh Aranganathan · Trainer'],
  [4, 4, 'Praveendar Sing C. · Trainer'],
]
export const photos = albums.flatMap(([start, end, caption]) =>
  Array.from({ length: end - start + 1 }, (_, i) => ({ id: start + i, caption })),
)
const featured = [17, 71, 25, 44, 84, 36, 61, 30]
photos.sort(
  (a, b) =>
    (featured.includes(a.id) ? featured.indexOf(a.id) : 99) -
    (featured.includes(b.id) ? featured.indexOf(b.id) : 99),
)

export function AcademyGallery({ preview = false }: { preview?: boolean }) {
  const rail = useRef<HTMLDivElement>(null)
  function scroll(direction: number) {
    const el = rail.current
    if (el) el.scrollBy({ left: direction * ((el.firstElementChild?.clientWidth ?? 0) + 20) })
  }
  const [expanded, setExpanded] = useState(false)
  const [index, setIndex] = useState(0)
  const dialog = useRef<HTMLDialogElement>(null)
  const current = photos[index]!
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
          <div className="flex items-center gap-2">
            <Link className="mr-3 inline-flex min-h-11 items-center text-sm font-semibold hover:underline" href="/achievements">
              View all achievements →
            </Link>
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
        {photos.slice(0, expanded ? photos.length : 8).map(({ id, caption }, i) => (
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
                src={'/academy/' + id + '-small.webp'}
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
            src={'/academy/' + current.id + '.webp'}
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
