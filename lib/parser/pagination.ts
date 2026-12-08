export function getPageNumber(url: string): number {
  try {
    const value = new URL(url).searchParams.get("page")
    const parsed = Number(value)

    return Number.isInteger(parsed) && parsed > 0 ? parsed : 1
  } catch {
    return 1
  }
}

export function findNextPageUrl(
  doc: Document,
  currentUrl: string
): string | null {
  const current = new URL(currentUrl)
  const currentPage = getPageNumber(currentUrl)

  const nextLink = doc.querySelector<HTMLAnchorElement>(
    'nav.pagination a[rel="next"], .pagination a[rel="next"], a[rel="next"]'
  )
  const nextHref = nextLink?.getAttribute("href")

  if (nextHref) {
    try {
      const url = new URL(nextHref, currentUrl)

      if (
        url.origin === current.origin &&
        url.pathname === current.pathname &&
        url.href !== current.href
      ) {
        return url.href
      }
    } catch {
      // Fall through to the numeric pagination fallback.
    }
  }

  const candidates: number[] = []

  for (const link of Array.from(
    doc.querySelectorAll<HTMLAnchorElement>(".pagination a[href]")
  )) {
    const href = link.getAttribute("href")

    if (!href) {
      continue
    }

    try {
      const url = new URL(href, currentUrl)

      if (url.origin !== current.origin || url.pathname !== current.pathname) {
        continue
      }

      const page = Number(url.searchParams.get("page"))

      if (Number.isInteger(page) && page > currentPage) {
        candidates.push(page)
      }
    } catch {
      // Ignore malformed links.
    }
  }

  if (candidates.length === 0) {
    return null
  }

  const nextPage = Math.min(...candidates)
  const nextUrl = new URL(currentUrl)
  nextUrl.searchParams.set("page", String(nextPage))

  return nextUrl.href
}
