import type { Meta, SyncError, SyncState } from "../types"
import { storageGet, storageSet } from "./chrome-storage"
import { META_KEY } from "./keys"

export const DEFAULT_META: Meta = {
  schemaVersion: 1,
  activeUsername: null,
  lastSyncedAt: null,
  sync: {
    status: "idle",
    jobId: null,
    tabId: null,
    page: 0,
    worksSeen: 0,
    worksUpdated: 0,
    startedAt: null,
    heartbeatAt: null,
    finishedAt: null,
    error: null
  }
}

export async function getMeta(): Promise<Meta> {
  const items = await storageGet<Record<string, unknown>>(META_KEY)
  const stored = items[META_KEY] as Partial<Meta> | undefined

  if (!stored) {
    return structuredClone(DEFAULT_META)
  }

  return {
    ...DEFAULT_META,
    ...stored,
    schemaVersion: 1,
    sync: {
      ...DEFAULT_META.sync,
      ...stored.sync
    }
  }
}

export async function setMeta(meta: Meta): Promise<void> {
  await storageSet({ [META_KEY]: meta })
}

export async function updateMeta(updater: (meta: Meta) => Meta): Promise<Meta> {
  const meta = await getMeta()
  const next = updater(meta)

  await setMeta(next)

  return next
}

export async function patchSyncState(patch: Partial<SyncState>): Promise<Meta> {
  return updateMeta((meta) => ({
    ...meta,
    sync: {
      ...meta.sync,
      ...patch
    }
  }))
}

export async function patchSyncProgress(
  jobId: string,
  patch: Partial<SyncState>
): Promise<void> {
  await updateMeta((meta) => {
    if (
      meta.sync.jobId !== jobId ||
      (meta.sync.status !== "running" && meta.sync.status !== "starting")
    ) {
      return meta
    }

    return {
      ...meta,
      sync: {
        ...meta.sync,
        ...patch
      }
    }
  })
}

export async function failSync(
  jobId: string,
  error: SyncError,
  keepTabId = true
): Promise<void> {
  await updateMeta((meta) => {
    if (
      meta.sync.jobId !== jobId ||
      meta.sync.status === "done" ||
      meta.sync.status === "cancelled"
    ) {
      return meta
    }

    const now = new Date().toISOString()

    return {
      ...meta,
      sync: {
        ...meta.sync,
        status: "error",
        error,
        finishedAt: now,
        heartbeatAt: now,
        tabId: keepTabId ? meta.sync.tabId : null
      }
    }
  })
}

export async function ensureMeta(): Promise<Meta> {
  const items = await storageGet<Record<string, unknown>>(META_KEY)

  if (!items[META_KEY]) {
    await setMeta(structuredClone(DEFAULT_META))
    return structuredClone(DEFAULT_META)
  }

  return getMeta()
}
