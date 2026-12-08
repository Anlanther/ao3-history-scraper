import { BANNER_MATCHES } from "../banner-matches"
import { AO3_ORIGIN } from "./constants"

export function readingsPathFor(username: string): string {
  return `/users/${encodeURIComponent(username)}/readings`
}

export function isReadingsUrl(url: string, username: string): boolean {
  try {
    const parsed = new URL(url)
    const decodedPath = decodeURIComponent(parsed.pathname).replace(/\/$/, "")

    return (
      parsed.origin === AO3_ORIGIN &&
      decodedPath.toLowerCase() === `/users/${username}/readings`.toLowerCase()
    )
  } catch {
    return false
  }
}

export function patternMatchesUrl(pattern: string, url: string): boolean {
  try {
    const parsed = new URL(url)
    const target = `${parsed.origin}${parsed.pathname}`
    const escaped = pattern
      .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
      .replace(/\*/g, ".*")

    return new RegExp(`^${escaped}$`, "i").test(target)
  } catch {
    return false
  }
}

export function bannerScriptFilesForUrl(url: string): {
  js: string[]
  css: string[]
} {
  const manifest = chrome.runtime.getManifest()
  const entries = (manifest.content_scripts ?? []).filter((entry) =>
    entry.matches?.some(
      (match) => BANNER_MATCHES.includes(match) && patternMatchesUrl(match, url)
    )
  )
  const js = entries.flatMap((entry) => entry.js ?? [])
  const css = entries.flatMap((entry) => entry.css ?? [])

  return { js, css }
}
