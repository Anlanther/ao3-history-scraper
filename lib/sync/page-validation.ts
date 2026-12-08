import { SyncFailure } from "./errors"

export function isCloudflareChallenge(
  html: string,
  response: Response
): boolean {
  if (response.headers.get("cf-mitigated") === "challenge") {
    return true
  }

  const sample = html.slice(0, 4000)

  return /just a moment|checking your browser|cf-chl|enable javascript and cookies/i.test(
    sample
  )
}

export function isErrorPage(doc: Document): boolean {
  return Boolean(
    doc.querySelector(
      "#main.system.errors, #main.errors, .system.errors.error-403, .system.errors.error-404, .system.errors.error-429, .system.errors.error-500"
    )
  )
}

export function documentLooksLikeChallenge(doc: Document): boolean {
  const sample = `${doc.title} ${doc.body?.innerText.slice(0, 500) ?? ""}`

  return /just a moment|checking your browser|cf-chl/i.test(sample)
}

export function assertReadingsRedirect(finalUrl: string): void {
  let pathname: string

  try {
    pathname = new URL(finalUrl).pathname
  } catch {
    return
  }

  if (pathname.startsWith("/users/login")) {
    throw new SyncFailure(
      "NOT_LOGGED_IN",
      "You are no longer logged in to AO3. Log in and try again."
    )
  }

  if (pathname.includes("/preferences")) {
    throw new SyncFailure(
      "HISTORY_DISABLED",
      "History is turned off in your AO3 preferences. Enable it and try again."
    )
  }
}
