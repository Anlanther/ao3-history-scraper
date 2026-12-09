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
