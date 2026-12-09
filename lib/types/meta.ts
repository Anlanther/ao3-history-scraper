import type { SyncState } from "./sync-state"

export type Meta = {
  schemaVersion: 1
  activeUsername: string | null
  lastSyncedAt: string | null
  sync: SyncState
}
