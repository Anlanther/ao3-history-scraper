import { assertNotCancelled } from "./session"
import type { SyncSession } from "../types"

export const MAX_PAGES = 1000
export const BASE_DELAY_MS = 1300
export const JITTER_MS = 900
export const MAX_FETCH_ATTEMPTS = 3

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function sleepWithCancel(
  session: SyncSession,
  ms: number
): Promise<void> {
  assertNotCancelled(session)

  // Use one timer per wait instead of a chain of short timers.
  // Chrome can throttle long timer chains in hidden tabs to one tick per
  // minute, which would make large history syncs crawl.
  await sleep(ms)
  assertNotCancelled(session)
}

export function randomDelay(): number {
  return BASE_DELAY_MS + Math.floor(Math.random() * JITTER_MS)
}

export function retryAfterMs(response: Response): number | null {
  const header = response.headers.get("retry-after")

  if (!header) {
    return null
  }

  const seconds = Number(header)

  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(seconds * 1000, 30_000)
  }

  const date = Date.parse(header)

  if (!Number.isNaN(date)) {
    return Math.max(0, Math.min(date - Date.now(), 30_000))
  }

  return null
}
