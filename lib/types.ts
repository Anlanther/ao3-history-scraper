export type Author = {
  name: string
  url?: string
}

export type ParsedWork = {
  workId: string
  title: string
  authors: Author[]
  workUrl: string
  visitCount: number
  lastVisitedRaw: string
  lastVisitedAt: string | null
  lastVisitedPrecision: "relative" | "date" | "unknown"
  updateAvailable: boolean
}

export type StoredWork = ParsedWork & {
  schemaVersion: 1
  firstSyncedAt: string
  lastSyncedAt: string
  lastSeenJobId: string
  inLatestHistory: boolean
  removedFromHistoryAt?: string
}

export type SyncStatus =
  "idle" | "starting" | "running" | "done" | "error" | "cancelled"

export type SyncErrorCode =
  | "BUSY"
  | "NOT_LOGGED_IN"
  | "HISTORY_DISABLED"
  | "ACCOUNT_MISMATCH"
  | "RATE_LIMITED"
  | "CLOUDFLARE"
  | "NETWORK"
  | "HTTP_ERROR"
  | "PARSE_ERROR"
  | "TAB_CLOSED"
  | "UNEXPECTED_PAGE"
  | "CANCELLED"
  | "STORAGE_ERROR"
  | "UNKNOWN"

export type SyncError = {
  code: SyncErrorCode
  message: string
  retryable: boolean
}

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

export type Meta = {
  schemaVersion: 1
  activeUsername: string | null
  lastSyncedAt: string | null
  sync: SyncState
}

export type ExportWork = Omit<StoredWork, "lastSeenJobId" | "schemaVersion">

export type ExportFile = {
  schemaVersion: 1
  exportedAt: string
  extensionVersion: string
  account: string | null
  lastSyncedAt: string | null
  works: ExportWork[]
}

export type StartSyncResponse =
  { ok: true; jobId: string } | { ok: false; error: SyncError }

export type ImportResponse =
  | { ok: true; imported: number; account: string }
  | { ok: false; error: SyncError }

export type RefreshBannersResponse = {
  updated: number
  failed: number
}

export type CancelSyncResponse = {
  ok: boolean
}

export type ContentRefreshResponse = {
  ok: boolean
}

export type SyncFinishedMessage = {
  type: "SYNC_FINISHED"
  jobId: string
  status: "done" | "error" | "cancelled"
  keepTabOpen: boolean
}

export type ContentCancelMessage = {
  type: "SYNC_CANCEL"
  jobId: string
}

export type ContentRefreshMessage = {
  type: "REFRESH_BANNERS"
}

export type StartSyncMessage = {
  type: "START_SYNC"
}

export type CancelSyncMessage = {
  type: "CANCEL_SYNC"
}

export type RefreshBannersMessage = {
  type: "REFRESH_BANNERS"
}

export type ImportDataMessage = {
  type: "IMPORT_DATA"
  text: string
}

export type ExtensionMessage =
  | StartSyncMessage
  | CancelSyncMessage
  | RefreshBannersMessage
  | ImportDataMessage
  | SyncFinishedMessage
  | ContentCancelMessage
  | ContentRefreshMessage
