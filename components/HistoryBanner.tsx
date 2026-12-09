import type { StoredWork } from "../lib/types"

function formatVisitCount(count: number): string {
  return count === 1 ? "Visited 1 time" : `Visited ${count} times`
}

function formatSyncedAt(value: string): string {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return "recently"
  }

  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(date)
}

type HistoryBannerProps = {
  work: StoredWork
  compact?: boolean
}

export function HistoryBanner({ work, compact = false }: HistoryBannerProps) {
  return (
    <div
      className={`ao3hs-banner${compact ? " ao3hs-banner--compact" : ""}`}
      role="note"
      aria-label="AO3 history statistics for this work"
    >
      <span className="ao3hs-label">AO3 History</span>
      <span className="ao3hs-stat">{formatVisitCount(work.visitCount)}</span>
      <span className="ao3hs-divider" aria-hidden="true">
        ·
      </span>
      <span>
        Last visited{" "}
        <span className="ao3hs-stat">
          {work.lastVisitedRaw || "an unknown date"}
        </span>
      </span>
      <span className="ao3hs-divider" aria-hidden="true">
        ·
      </span>
      <span className="ao3hs-muted">
        Synced {formatSyncedAt(work.lastSyncedAt)}
      </span>
    </div>
  )
}
