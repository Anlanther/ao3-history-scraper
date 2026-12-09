import type { Author } from "./author"

export type ParsedWork = {
  workId: string
  title: string
  authors: Author[]
  workUrl: string
  visitCount: number
  lastVisitedRaw: string
  lastVisitedAt: string | null
  lastVisitedPrecision: "relative" | "date" | "unknown"
  updateAvailable: boolean
}
