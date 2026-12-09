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
