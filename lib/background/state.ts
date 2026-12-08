export const cancelledJobs = new Set<string>()

let startLock = false

export function isSyncActive(status: string): boolean {
  return status === "starting" || status === "running"
}

export function acquireStartLock(): boolean {
  if (startLock) {
    return false
  }

  startLock = true

  return true
}

export function releaseStartLock(): void {
  startLock = false
}
