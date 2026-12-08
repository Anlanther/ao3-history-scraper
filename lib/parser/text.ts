export const VISIT_COUNT_RE = /Visited\s+(once|\d[\d,]*)(?:\s+times?)?/i
export const UPDATE_RE =
  /\((?:Update available|Minor edits made since then)\.?\)/i
export const MARKED_FOR_LATER_RE = /\(Marked for Later\.?\)/i
export const VERSION_MARKER_RE =
  /\((?:Update available|Minor edits made since then|Latest version)\.?\)/gi
export const MARKED_FOR_LATER_MARKER_RE = /\(Marked for Later\.?\)/gi

export function normalizeText(value: string | null | undefined): string {
  return (value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

export function parseVisitCount(viewedText: string): number {
  const match = viewedText.match(VISIT_COUNT_RE)

  if (!match) {
    return 0
  }

  const value = match[1]?.toLowerCase()

  if (!value) {
    return 0
  }

  if (value === "once") {
    return 1
  }

  const parsed = Number(value.replace(/,/g, ""))

  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
}

export function extractLastVisitedRaw(viewedText: string): string {
  const withoutCount = viewedText.replace(VISIT_COUNT_RE, " ")
  const withoutVersionMarkers = withoutCount.replace(VERSION_MARKER_RE, " ")
  const withoutLaterMarker = withoutVersionMarkers.replace(
    MARKED_FOR_LATER_MARKER_RE,
    " "
  )

  return normalizeText(
    withoutLaterMarker.replace(/^.*?Last visited:\s*/i, "")
  ).replace(/[.\s]+$/, "")
}
