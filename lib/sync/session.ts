import { CancelledError } from "./errors"

export type SyncSession = {
  readonly jobId: string
  cancelRequested: boolean
  currentAbortController: AbortController | null
}

let activeSession: SyncSession | null = null

export function createSyncSession(jobId: string): SyncSession {
  return {
    jobId,
    cancelRequested: false,
    currentAbortController: null
  }
}

export function requestCancel(session: SyncSession): void {
  session.cancelRequested = true
  session.currentAbortController?.abort()
}

export function assertNotCancelled(session: SyncSession): void {
  if (session.cancelRequested) {
    throw new CancelledError()
  }
}

export function setActiveSession(session: SyncSession | null): void {
  activeSession = session
}

export function getActiveSession(): SyncSession | null {
  return activeSession
}

export function cancelActiveSession(jobId: string): boolean {
  if (!activeSession || activeSession.jobId !== jobId) {
    return false
  }

  requestCancel(activeSession)

  return true
}
