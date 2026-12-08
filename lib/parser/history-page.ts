import type { ParsedWork } from "../types"
import { findNextPageUrl, getPageNumber } from "./pagination"
import { detectUsernameFromDocument } from "./username"
import { parseWorkItem } from "./work-item"

export type ParsedHistoryPage = {
  works: ParsedWork[]
  nextPageUrl: string | null
  page: number
  username: string | null
  hasHistoryList: boolean
}

export function parseHistoryPage(
  doc: Document,
  url: string,
  now: Date = new Date()
): ParsedHistoryPage {
  const username = detectUsernameFromDocument(doc)
  const list =
    doc.querySelector("ol.reading.work.index.group") ??
    doc.querySelector("ol.reading")
  const items = list ? Array.from(list.children) : []
  const works: ParsedWork[] = []

  for (const item of items) {
    const work = parseWorkItem(item, url, now)

    if (work) {
      works.push(work)
    }
  }

  return {
    works,
    nextPageUrl: findNextPageUrl(doc, url),
    page: getPageNumber(url),
    username,
    hasHistoryList: Boolean(list)
  }
}
