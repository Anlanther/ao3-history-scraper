import type { SyncError } from "../types"

export class SyncFailure extends Error {
  readonly code: SyncError["code"]
  readonly retryable: boolean

  constructor(code: SyncError["code"], message: string, retryable = false) {
    super(message)
    this.name = "SyncFailure"
    this.code = code
    this.retryable = retryable
  }
}

export class CancelledError extends Error {
  constructor() {
    super("The sync was cancelled.")
    this.name = "CancelledError"
  }
}

export function toSyncError(caught: unknown): SyncError {
  if (caught instanceof SyncFailure) {
    return {
      code: caught.code,
      message: caught.message,
      retryable: caught.retryable
    }
  }

  const message =
    caught instanceof Error
      ? caught.message
      : "The history page could not be parsed."

  return {
    code: /quota|storage/i.test(message) ? "STORAGE_ERROR" : "PARSE_ERROR",
    message,
    retryable: true
  }
}
