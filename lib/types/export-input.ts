import type { StoredWork } from "./stored-work"

export type ExportInput = {
  username: string | null
  works: StoredWork[]
  lastSyncedAt: string | null
  extensionVersion: string
  exportedAt?: Date
}
