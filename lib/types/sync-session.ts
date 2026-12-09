export type SyncSession = {
  readonly jobId: string
  cancelRequested: boolean
  currentAbortController: AbortController | null
}
