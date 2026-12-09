import type { SyncError } from "./sync-error"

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
