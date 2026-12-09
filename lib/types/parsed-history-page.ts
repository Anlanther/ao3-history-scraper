import type { ParsedWork } from "./parsed-work"

export type ParsedHistoryPage = {
  works: ParsedWork[]
  nextPageUrl: string | null
  page: number
  username: string | null
  hasHistoryList: boolean
}
