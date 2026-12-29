import { localDB, type PortalLocalEntry } from './index'

export type LocalPortal = 'student' | 'coach'
export type LocalIdentity = { owner: string; portal: LocalPortal }

const maxSnapshotAge = 24 * 60 * 60 * 1000
const scopeOf = ({ owner, portal }: LocalIdentity) => JSON.stringify([portal, owner])

export function getPortalEntry<T>(identity: LocalIdentity, key: string) {
  return localDB.portalEntries.get([scopeOf(identity), key]) as Promise<(PortalLocalEntry & { data: T }) | undefined>
}

export async function readSnapshot<T>(identity: LocalIdentity, key: string) {
  const entry = await getPortalEntry<T>(identity, key)
  if (entry?.kind === 'snapshot' && Date.now() - entry.savedAt < maxSnapshotAge) return entry
}

export async function savePortalEntry(identity: LocalIdentity, key: string, kind: PortalLocalEntry['kind'], data: unknown) {
  await localDB.portalEntries.put({ scope: scopeOf(identity), owner: identity.owner, key, kind, data, savedAt: Date.now() })
}

export async function deletePortalEntry(identity: LocalIdentity, key: string) {
  await localDB.portalEntries.delete([scopeOf(identity), key])
}

export function listPortalEntries(identity: LocalIdentity, kind: PortalLocalEntry['kind']) {
  return localDB.portalEntries.where('[scope+kind]').equals([scopeOf(identity), kind])
}

export function localPrivateWork(owner: string) {
  return localDB.portalEntries.where('owner').equals(owner).filter(entry => entry.kind === 'attendance' || entry.kind === 'draft')
}

export async function clearLocalAccount(owner: string) {
  await localDB.portalEntries.where('owner').equals(owner).delete()
}
