import { Decompress } from 'fzstd'
import Papa from 'papaparse'
import { columns, decodePuzzle, type Entry } from './lichess'
import { batchLimit, library, matches, warningLimit, type Job } from './library-db'

let cancelled = false
const send = (message: string, done = false) => self.postMessage({ message, done })
function check() {
  if (cancelled) throw Error('Import cancelled. Existing puzzles are unchanged.')
}
async function* lines(file: File) {
  const decoder = new TextDecoder()
  let buffer = ''
  const z = file.name.toLowerCase().endsWith('.zst')
    ? new Decompress((chunk) => {
        buffer += decoder.decode(chunk, { stream: true })
        if (buffer.length > 16000000) throw Error('Compressed block too large.')
      })
    : null
  for (let at = 0; at < file.size; at += 32768) {
    check()
    const chunk = new Uint8Array(await file.slice(at, at + 32768).arrayBuffer())
    const last = at + chunk.length >= file.size
    if (z) z.push(chunk, last)
    else buffer += decoder.decode(chunk, { stream: true })
    if (last) buffer += decoder.decode() + '\n'
    const rows = buffer.split(/\r?\n/)
    buffer = rows.pop()!
    if (buffer.length > 8192) throw Error('Invalid CSV row.')
    for (const row of rows) if (row.trim()) yield row
  }
}
async function run(job: Job) {
  const db = await library(job.user)
  async function discard() {
    const pending = await db.get('state', 'pending')
    if (!pending) return
    send('Removing unfinished import…')
    for (;;) {
      const tx = db.transaction('puzzles', 'readwrite')
      const ids = await tx.store.index('batch').getAllKeys(pending, 500)
      await Promise.all([...ids.map((id) => tx.store.delete(id)), tx.done])
      if (!ids.length) break
    }
    await db.delete('state', 'pending')
  }
  async function load(limit: number, fallback = false) {
    const batch = crypto.randomUUID()
    await db.put('state', batch, 'pending')
    const balanced =
      job.selection === 'balanced' || (job.selection !== 'ordered' && limit <= warningLimit)
    const buckets: Entry[][] = Array.from({ length: 5 }, () => [])
    const seen = new Set<string>()
    let added = 0,
      invalid = 0,
      duplicates = 0,
      read = 0,
      filtered = 0,
      last = 0
    let group: Entry[] = []
    const checkExisting = (await db.count('puzzles')) > 0
    const lower = job.min >= 2600 || job.max <= 400 ? job.min : Math.max(400, job.min)
    const upper = job.min >= 2600 || job.max <= 400 ? job.max : Math.min(job.max, 2600)
    let budget = Infinity
    const estimate = await navigator.storage?.estimate?.().catch(() => undefined)
    if (estimate?.quota) budget = Math.max(0, (estimate.quota - (estimate.usage || 0)) * 0.7)
    if (!estimate?.quota && !balanced) throw new DOMException('Unknown quota', 'QuotaExceededError')
    let bytes = 0
    async function flush() {
      if (!group.length) return
      check()
      const tx = db.transaction('puzzles', 'readwrite')
      if (!balanced) {
        bytes += group.reduce((sum, p) => sum + JSON.stringify(p).length * 2 + 512, 0)
        if (bytes > budget) throw new DOMException('Storage limit', 'QuotaExceededError')
      }
      await Promise.all([...group.map((p) => tx.store.add({ ...p, batch })), tx.done])
      added += group.length
      group = []
    }
    const prefix = fallback ? 'Limited space - smaller batch - ' : ''
    // Query primary keys in bounded groups before running expensive chess validation.
    async function* candidates() {
      let rows: string[][] = []
      async function* fresh() {
        check()
        const tx = checkExisting ? db.transaction('puzzles') : null
        const keys = tx ? await Promise.all(rows.map((r) => tx.store.getKey(r[0]))) : []
        for (const [i, raw] of rows.entries()) {
          if (keys[i]) duplicates++
          else yield raw
        }
        rows = []
      }
      for await (const row of lines(job.file)) {
        if (!read++) {
          if (row.trim() !== columns)
            throw Error('Choose a Lichess CSV with the original 11-column header.')
          continue
        }
        if (Date.now() - last > 350) {
          send(
            prefix +
              (read - 1).toLocaleString() +
              ' rows checked · ' +
              (balanced ? Math.min(limit, seen.size) : added + group.length).toLocaleString() +
              ' selected - ' +
              duplicates.toLocaleString() +
              ' duplicates skipped',
          )
          last = Date.now()
        }
        const raw = row.includes('"') ? Papa.parse<string[]>(row).data[0] : row.split(',')
        if (raw.length !== 11) {
          invalid++
          continue
        }
        if (
          !matches(job, +raw[3], +raw[5], raw[7].split(' ')) ||
          +raw[6] < job.minPlays ||
          (job.moves && raw[2].trim().split(/\s+/).length !== job.moves * 2)
        ) {
          filtered++
          continue
        }
        rows.push(raw)
        if (rows.length >= 500) yield* fresh()
      }
      if (rows.length) yield* fresh()
    }
    for await (const raw of candidates()) {
      const band = Math.max(
        0,
        Math.min(4, Math.floor(((+raw[3] - lower) * 5) / Math.max(1, upper - lower))),
      )
      if (balanced && buckets[band]?.length >= limit) continue
      if (seen.has(raw[0])) {
        duplicates++
        continue
      }
      let entry: Entry
      try {
        entry = decodePuzzle(raw)
      } catch {
        invalid++
        continue
      }
      seen.add(entry.id)
      if (balanced) {
        buckets[band].push(entry)
        if (
          buckets.reduce((n, b) => n + Math.min(b.length, Math.ceil(limit / 5)), 0) >= limit &&
          (limit < 5 || buckets.every((b) => b.length >= Math.floor(limit / 5)))
        )
          break
      } else {
        group.push(entry)
        if (group.length >= 250 || added + group.length >= limit) await flush()
        if (added >= limit) break
      }
    }
    if (!read) throw Error('The file is empty.')
    if (balanced) {
      outer: for (let i = 0; i < limit; i++) {
        let found = false
        for (const bucket of buckets) {
          const entry = bucket[i]
          if (!entry) continue
          found = true
          bytes += JSON.stringify(entry).length * 2 + 512
          if (bytes > budget || added + group.length >= limit) break outer
          group.push(entry)
          if (group.length >= 250) await flush()
        }
        if (!found) break
      }
    }
    await flush()
    check()
    await db.delete('state', 'pending')
    send(
      prefix +
        added.toLocaleString() +
        ' imported · ' +
        duplicates +
        ' duplicates · ' +
        invalid +
        ' invalid · ' +
        filtered +
        ' filtered' +
        (added < limit && Number.isFinite(limit)
          ? ' · Target not reached. Check filters and free space.'
          : ''),
      true,
    )
  }
  try {
    await discard()
    if (!Number.isSafeInteger(job.limit) || job.limit < 1 || job.limit > batchLimit)
      throw Error('Choose between 1 and 50,000 new puzzles per import.')
    if (job.selection === 'balanced' && job.limit > warningLimit)
      throw Error('Balanced imports support up to 10,000 puzzles.')
    if (
      !Number.isSafeInteger(job.minPlays) ||
      job.minPlays < 0 ||
      !Number.isInteger(job.moves) ||
      job.moves < 0 ||
      job.moves > 32
    )
      throw Error('Check plays and solution length.')
    let limit = job.limit
    while (true) {
      try {
        await load(limit, limit !== job.limit)
        break
      } catch (e) {
        await discard()
        if (cancelled) check()
        if (!(e instanceof DOMException) || e.name !== 'QuotaExceededError' || limit <= 1) throw e
        limit = limit > warningLimit ? warningLimit : Math.floor(limit / 2)
      }
    }
  } finally {
    db.close()
  }
}
self.onmessage = ({ data }: { data: Job | 'cancel' }) => {
  if (data === 'cancel') {
    cancelled = true
    return
  }
  navigator.locks
    .request('lichess-import-' + data.user, { ifAvailable: true }, async (lock) => {
      if (!lock) throw Error('Another tab is importing. Wait for it to finish.')
      await run(data)
    })
    .catch((e) =>
      send(e instanceof Error ? e.message : 'Import failed. Check browser storage.', true),
    )
}
