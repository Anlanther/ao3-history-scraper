export function getJobIdFromHash(): string | null {
  const match = window.location.hash.match(/ao3hs-job=([^&]+)/)

  if (!match?.[1]) {
    return null
  }

  try {
    return decodeURIComponent(match[1])
  } catch {
    return match[1]
  }
}

export function clearJobHash(): void {
  window.history.replaceState(
    null,
    "",
    `${window.location.pathname}${window.location.search}`
  )
}
