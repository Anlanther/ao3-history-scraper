import type { ParsedWork } from "./parsed-work"

export type StoredWork = ParsedWork & {
  schemaVersion: 1
  firstSyncedAt: string
  lastSyncedAt: string
  lastSeenJobId: string
  inLatestHistory: boolean
  removedFromHistoryAt?: string
}
