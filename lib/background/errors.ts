import type { SyncError } from "../types"

export function makeError(
  code: SyncError["code"],
  message: string,
  retryable = false
): SyncError {
  return { code, message, retryable }
}

export function classifyUnexpectedPage(url: string): SyncError {
  try {
    const parsed = new URL(url)

    if (parsed.pathname.startsWith("/users/login")) {
      return makeError(
        "NOT_LOGGED_IN",
        "You are not logged in to AO3 in this browser. Log in and try again."
      )
    }

    if (parsed.pathname.includes("/preferences")) {
      return makeError(
        "HISTORY_DISABLED",
        "History is turned off in your AO3 preferences. Enable it and try again."
      )
    }
  } catch {
    // Fall through to the generic error.
  }

  return makeError(
    "UNEXPECTED_PAGE",
    "AO3 returned an unexpected page instead of your history. Try again."
  )
}
