'use client'
import { useEffect, useRef, useState } from 'react'

export function WorksheetReader({ id, title }: { id: string; title: string }) {
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState(1)
  const details = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    // Native details can be opened before React attaches its toggle handler.
    if (details.current?.open) setOpen(true)
  }, [])
  return (
    <details
      ref={details}
      className="rounded-xl border p-4 print:hidden"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary className="cursor-pointer font-semibold">{title}</summary>
      {open && <Page key={page} id={id} title={title} page={page} change={setPage} />}
    </details>
  )
}

function Page({
  id,
  title,
  page,
  change,
}: {
  id: string
  title: string
  page: number
  change: (n: number) => void
}) {
  const [result, setResult] = useState<{ url: string; count: number }>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    let url = ''
    async function load() {
      const response = await fetch('/api/worksheet-view/' + id + '?page=' + page, {
        signal: controller.signal,
        cache: 'no-store',
      })
      if (!response.ok || response.headers.get('content-type') !== 'image/webp') throw new Error()
      const blob = await response.blob()
      if (controller.signal.aborted) return
      url = URL.createObjectURL(blob)
      setResult({ url, count: Number(response.headers.get('x-page-count')) })
    }
    load().catch(() => {
      if (!controller.signal.aborted) setFailed(true)
    })
    return () => {
      controller.abort()
      if (url) URL.revokeObjectURL(url)
    }
  }, [id, page])
  if (failed)
    return (
      <p role="alert">This page is unavailable. Sign in again or ask your coach to check access.</p>
    )
  if (!result) return <p role="status">Loading page {page}…</p>
  const button = 'rounded-lg border px-3 py-2 disabled:opacity-40'
  return (
    <div className="mt-4">
      <div className="flex items-center justify-between gap-1 text-sm mb-3">
        <button
          type="button"
          className={button}
          disabled={page === 1}
          onClick={() => change(page - 1)}
        >
          Previous
        </button>
        <span>
          {page} / {result.count}
        </span>
        <button
          type="button"
          className={button}
          disabled={page >= result.count}
          onClick={() => change(page + 1)}
        >
          Next
        </button>
      </div>
      <div
        className="max-h-[70vh] overflow-auto bg-neutral-100"
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="mx-auto w-full max-w-4xl select-none"
          draggable={false}
          alt={title + ' – page ' + page}
          src={result.url}
        />
      </div>
    </div>
  )
}
