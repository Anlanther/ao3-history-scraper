import type { ExportWork, ParsedWork, StoredWork } from "../types"
import { storageGet, storageRemove, storageSet } from "./chrome-storage"
import { accountWorkPrefix, WORK_KEY_PREFIX, workStorageKey } from "./keys"

export async function getWork(
  username: string,
  workId: string
): Promise<StoredWork | null> {
  const key = workStorageKey(username, workId)
  const items = await storageGet<Record<string, unknown>>(key)
  const work = items[key] as StoredWork | undefined

  return work ?? null
}

export async function getAllWorks(username?: string): Promise<StoredWork[]> {
  const items = await storageGet<Record<string, unknown>>(null)
  const prefix = username ? accountWorkPrefix(username) : WORK_KEY_PREFIX
  const works: StoredWork[] = []

  for (const [key, value] of Object.entries(items)) {
    if (!key.startsWith(prefix)) {
      continue
    }

    if (value && typeof value === "object" && "workId" in value) {
      works.push(value as StoredWork)
    }
  }

  return works
}

export async function upsertWorks(
  username: string,
  works: ParsedWork[],
  jobId: string,
  syncedAt: string
): Promise<number> {
  if (works.length === 0) {
    return 0
  }

  const keys = works.map((work) => workStorageKey(username, work.workId))
  const existing =
    await storageGet<Record<string, StoredWork | undefined>>(keys)
  const updates: Record<string, StoredWork> = {}

  for (const [index, work] of works.entries()) {
    const key = keys[index]

    if (!key) {
      continue
    }

    const previous = existing[key]
    const stored: StoredWork = {
      ...work,
      schemaVersion: 1,
      firstSyncedAt: previous?.firstSyncedAt ?? syncedAt,
      lastSyncedAt: syncedAt,
      lastSeenJobId: jobId,
      inLatestHistory: true
    }

    updates[key] = stored
  }

  await storageSet(updates)

  return Object.keys(updates).length
}

const IMPORT_CHUNK_SIZE = 100

export async function importWorks(
  username: string,
  works: ExportWork[],
  importedAt: string
): Promise<number> {
  let imported = 0

  for (let start = 0; start < works.length; start += IMPORT_CHUNK_SIZE) {
    const chunk = works.slice(start, start + IMPORT_CHUNK_SIZE)
    const keys = chunk.map((work) => workStorageKey(username, work.workId))
    const existing =
      await storageGet<Record<string, StoredWork | undefined>>(keys)
    const updates: Record<string, StoredWork> = {}

    for (const [index, work] of chunk.entries()) {
      const key = keys[index]

      if (!key) {
        continue
      }

      const previous = existing[key]
      const lastSyncedAt = work.lastSyncedAt || importedAt
      const stored: StoredWork = {
        workId: work.workId,
        title: work.title,
        authors: work.authors,
        workUrl: work.workUrl,
        visitCount: work.visitCount,
        lastVisitedRaw: work.lastVisitedRaw,
        lastVisitedAt: work.lastVisitedAt,
        lastVisitedPrecision: work.lastVisitedPrecision,
        updateAvailable: work.updateAvailable,
        schemaVersion: 1,
        firstSyncedAt:
          previous?.firstSyncedAt || work.firstSyncedAt || lastSyncedAt,
        lastSyncedAt,
        lastSeenJobId: previous?.lastSeenJobId ?? `import:${importedAt}`,
        inLatestHistory: work.inLatestHistory
      }

      if (work.removedFromHistoryAt) {
        stored.removedFromHistoryAt = work.removedFromHistoryAt
      }

      updates[key] = stored
      imported += 1
    }

    await storageSet(updates)
  }

  return imported
}

export async function markUnseenWorks(
  username: string,
  jobId: string,
  removedAt: string
): Promise<number> {
  const items = await storageGet<Record<string, unknown>>(null)
  const prefix = accountWorkPrefix(username)
  const updates: Record<string, StoredWork> = {}

  for (const [key, value] of Object.entries(items)) {
    if (!key.startsWith(prefix)) {
      continue
    }

    const work = value as StoredWork | undefined

    if (!work || work.lastSeenJobId === jobId || !work.inLatestHistory) {
      continue
    }

    updates[key] = {
      ...work,
      inLatestHistory: false,
      removedFromHistoryAt: removedAt
    }
  }

  if (Object.keys(updates).length > 0) {
    await storageSet(updates)
  }

  return Object.keys(updates).length
}

export async function removeWorkKey(key: string): Promise<void> {
  await storageRemove(key)
}
