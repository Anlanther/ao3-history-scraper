import { parseLastVisited } from "../date-parser"
import type { Author, ParsedWork } from "../types"
import {
  extractLastVisitedRaw,
  MARKED_FOR_LATER_RE,
  normalizeText,
  parseVisitCount,
  UPDATE_RE
} from "./text"

const WORK_PATH_RE = /\/works\/(\d+)/

function getWorkId(li: Element): string | null {
  const idMatch = li.id.match(/^work_(\d+)$/)

  if (idMatch?.[1]) {
    return idMatch[1]
  }

  const titleLink = li.querySelector<HTMLAnchorElement>(
    ".header.module h4.heading a[href*='/works/']"
  )
  const hrefMatch = titleLink?.getAttribute("href")?.match(WORK_PATH_RE)

  return hrefMatch?.[1] ?? null
}

function getTitleLink(li: Element): HTMLAnchorElement | null {
  return li.querySelector<HTMLAnchorElement>(
    ".header.module h4.heading a[href*='/works/']"
  )
}

function getAuthors(li: Element, baseUrl: string): Author[] {
  const authorLinks = Array.from(
    li.querySelectorAll<HTMLAnchorElement>(
      ".header.module h4.heading a[rel='author']"
    )
  )

  const authors: Author[] = []
  const seen = new Set<string>()

  for (const link of authorLinks) {
    const name = normalizeText(link.textContent)

    if (!name) {
      continue
    }

    const href = link.getAttribute("href")
    let url: string | undefined

    if (href) {
      try {
        url = new URL(href, baseUrl).href
      } catch {
        url = undefined
      }
    }

    const key = `${name}\u0000${url ?? ""}`

    if (seen.has(key)) {
      continue
    }

    seen.add(key)
    authors.push(url ? { name, url } : { name })
  }

  return authors
}

export function parseWorkItem(
  item: Element,
  pageUrl: string,
  now: Date
): ParsedWork | null {
  if (item.tagName !== "LI") {
    return null
  }

  if (item.classList.contains("deleted")) {
    return null
  }

  const viewedHeading = item.querySelector("h4.viewed.heading")
  const viewedText = normalizeText(viewedHeading?.textContent)

  if (!viewedText || MARKED_FOR_LATER_RE.test(viewedText)) {
    return null
  }

  const workId = getWorkId(item)
  const titleLink = getTitleLink(item)
  const title = normalizeText(titleLink?.textContent)

  if (!workId || !title) {
    return null
  }

  const visitCount = parseVisitCount(viewedText)
  const lastVisitedRaw = extractLastVisitedRaw(viewedText)
  const lastVisited = parseLastVisited(lastVisitedRaw, now)
  const baseUrl = new URL(pageUrl).origin

  return {
    workId,
    title,
    authors: getAuthors(item, pageUrl),
    workUrl: `${baseUrl}/works/${workId}`,
    visitCount,
    lastVisitedRaw,
    lastVisitedAt: lastVisited.at,
    lastVisitedPrecision: lastVisited.precision,
    updateAvailable: UPDATE_RE.test(viewedText)
  }
}
