import { Dexie, type Table } from 'dexie'

export type DraftOperation = {
  key: [string, string, string]
  operationId: string
  baseRevision: number
  patch: Record<string, unknown>
}
export type SyncResult =
  | { status: 'saved'; revision: number }
  | { status: 'conflict'; revision: number }
  | { status: 'sign-in-required' }

export function openDraftQueue(site: string, user: string) {
  const db = new Dexie('business-site-drafts') as Dexie & {
    pending: Table<DraftOperation, DraftOperation['key']>
  }
  db.version(1).stores({ pending: '' })

  // Dexie uses an out-of-line IndexedDB key because the operation carries a key tuple.
  // Scope reads and writes to the currently authenticated user.
  const keyFor = (record: string): DraftOperation['key'] => [site, user, record]
  return {
    async queue(record: string, baseRevision: number, patch: Record<string, unknown>) {
      const key = keyFor(record)
      const operation = { key, operationId: crypto.randomUUID(), baseRevision, patch }
      await db.pending.add(operation, key)
      return operation
    },
    read(record: string) {
      return db.pending.get(keyFor(record))
    },
    async sync(record: string, submit: (operation: DraftOperation) => Promise<SyncResult>) {
      const key = keyFor(record)
      const operation = await db.pending.get(key)
      if (!operation) return undefined
      const result = await submit(operation)
      if (result.status === 'saved') {
        await db.transaction('rw', db.pending, async () => {
          const current = await db.pending.get(key)
          if (current?.operationId === operation.operationId) await db.pending.delete(key)
        })
      }
      return result
    },
    close() {
      db.close()
    },
  }
}


