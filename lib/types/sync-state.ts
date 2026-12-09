import type { SyncError } from "./sync-error"
import type { SyncStatus } from "./sync-status"

export type SyncState = {
  status: SyncStatus
  jobId: string | null
  tabId: number | null
  page: number
  worksSeen: number
  worksUpdated: number
  startedAt: string | null
  heartbeatAt: string | null
  finishedAt: string | null
  error: SyncError | null
}
