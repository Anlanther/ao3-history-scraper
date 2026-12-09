import { useMemo } from "react"

import type { StoredWork } from "../lib/types"

/**
 * Derives the popup summary counts from the stored works in a single pass.
 */
export function useHistorySummary(works: StoredWork[]) {
  return useMemo(() => {
    const activeWorks = works.filter((work) => work.inLatestHistory)

    return {
      activeCount: activeWorks.length,
      archivedCount: works.length - activeWorks.length,
      totalVisits: activeWorks.reduce(
        (total, work) => total + work.visitCount,
        0
      )
    }
  }, [works])
}
