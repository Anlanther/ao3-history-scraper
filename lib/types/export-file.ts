import type { ExportWork } from "./export-work"

export type ExportFile = {
  schemaVersion: 1
  exportedAt: string
  extensionVersion: string
  account: string | null
  lastSyncedAt: string | null
  works: ExportWork[]
}
