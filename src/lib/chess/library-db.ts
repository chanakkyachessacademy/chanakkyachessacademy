import { openDB, type DBSchema } from 'idb'
import type { Entry } from './lichess'
export const warningLimit = 10_000
export const batchLimit = 50_000
export type Filters = { min: number; max: number; pop: number; theme: string }
export type Job = Filters & {
  user: string
  file: File
  limit: number
  selection: 'auto' | 'ordered' | 'balanced'
  minPlays: number
  moves: number
}
export const defaults: Filters = { min: 0, max: 10000, pop: -100, theme: '' }
interface Library extends DBSchema {
  puzzles: {
    value: Entry & { batch: string }
    key: string
    indexes: { rating: number; themes: string; batch: string }
  }
  state: { value: string; key: string }
}
export function library(user: string) {
  return openDB<Library>('lichess-library-' + user, 1, {
    upgrade(db) {
      const store = db.createObjectStore('puzzles', { keyPath: 'id' })
      store.createIndex('rating', 'rating')
      store.createIndex('themes', 'themes', { multiEntry: true })
      store.createIndex('batch', 'batch')
      db.createObjectStore('state')
    },
  })
}
export function matches(f: Filters, rating: number, pop: number, tags: string[]) {
  return (
    rating >= f.min &&
    rating <= f.max &&
    pop >= f.pop &&
    (!f.theme || tags.includes(f.theme.trim()))
  )
}
export function puzzleSearch(entry: Entry, query: string) {
  if (query.trim().startsWith('#')) return entry.id === query.trim().slice(1)
  const text = query.trim().replace(/^#/, '').toLowerCase().replace(/\s+/g, '')
  return (
    !text ||
    entry.id.toLowerCase().includes(text) ||
    entry.themes.some((t) => t.toLowerCase().includes(text)) ||
    entry.raw[9]
      ?.toLowerCase()
      .replace(/[_\s]+/g, '')
      .includes(text)
  )
}
export async function browse(
  user: string,
  f: Filters,
  after?: [number, string],
  signal?: AbortSignal,
  query = '',
) {
  const db = await library(user)
  try {
    const tx = db.transaction(['state', 'puzzles'])
    const hidden = await tx.objectStore('state').get('pending')
    const store = tx.objectStore('puzzles')
    const count = (await store.count()) - (hidden ? await store.index('batch').count(hidden) : 0)
    const rows: Entry[] = []
    const theme = f.theme.trim()
    if (query.trim().startsWith('#')) {
      const entry = await store.get(query.trim().slice(1))
      if (
        entry &&
        entry.batch !== hidden &&
        matches(f, entry.rating, entry.popularity, entry.themes)
      )
        rows.push(entry)
      return { count, rows }
    }
    const idx = store.index(theme ? 'themes' : 'rating')
    let c = await idx.openCursor(theme || IDBKeyRange.bound(after?.[0] ?? f.min, f.max))
    if (c && after && c.key === (theme || after[0]) && c.primaryKey < after[1])
      c = await c.continuePrimaryKey(c.key, after[1])
    while (c && !signal?.aborted && rows.length < 13) {
      const v = c.value
      if (
        v.id !== after?.[1] &&
        v.batch !== hidden &&
        matches(f, v.rating, v.popularity, v.themes) &&
        puzzleSearch(v, query)
      )
        rows.push(v)
      c = await c.continue()
    }
    return { count, rows }
  } finally {
    db.close()
  }
}

export async function* localCandidates(user: string, min: number, max: number) {
  const db = await library(user)
  try {
    const pending = await db.get('state', 'pending')
    const keys = await db.getAllKeysFromIndex('puzzles', 'rating', IDBKeyRange.bound(min, max))
    for (let i = keys.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[keys[i], keys[j]] = [keys[j], keys[i]]
    }
    for (let i = 0; i < keys.length; i += 300) {
      const tx = db.transaction('puzzles')
      const rows = await Promise.all(keys.slice(i, i + 300).map((id) => tx.store.get(id)))
      yield rows.filter((p): p is NonNullable<typeof p> => !!p && p.batch !== pending)
    }
  } finally {
    db.close()
  }
}
