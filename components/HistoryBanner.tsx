import type { StoredWork } from "../lib/types"

export const BANNER_STYLES = `
:host {
  display: block;
  margin: 0 0 1.25em;
  font-family: inherit;
  font-size: 14px;
  line-height: 1.5;
}

:host(.ao3hs-inline) {
  margin: 0.5em 0;
}

* {
  box-sizing: border-box;
}

.ao3hs-banner {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.25rem 0.6rem;
  padding: 0.7rem 0.9rem;
  border: 1px solid #e3cbb9;
  border-left: 4px solid #8b1e3f;
  border-radius: 4px;
  background: #fdf4ea;
  color: #2b1b1b;
}

.ao3hs-banner--compact {
  padding: 0.4rem 0.65rem;
  border-left-width: 3px;
  font-size: 12px;
}

.ao3hs-label {
  color: #8b1e3f;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.ao3hs-stat {
  font-weight: 600;
}

.ao3hs-divider {
  color: #b49c8d;
}

.ao3hs-muted {
  color: #6f5a50;
}

:host(.ao3hs-dark) .ao3hs-banner {
  border-color: #59413d;
  border-left-color: #e08aa5;
  background: #2a2020;
  color: #f7ece6;
}

:host(.ao3hs-dark) .ao3hs-label {
  color: #f0a7bd;
}

:host(.ao3hs-dark) .ao3hs-muted {
  color: #cfb8ad;
}

:host(.ao3hs-dark) .ao3hs-divider {
  color: #8b7166;
}

@media (prefers-color-scheme: dark) {
  :host(:not(.ao3hs-light)) .ao3hs-banner {
    border-color: #59413d;
    border-left-color: #e08aa5;
    background: #2a2020;
    color: #f7ece6;
  }

  :host(:not(.ao3hs-light)) .ao3hs-label {
    color: #f0a7bd;
  }

  :host(:not(.ao3hs-light)) .ao3hs-muted {
    color: #cfb8ad;
  }

  :host(:not(.ao3hs-light)) .ao3hs-divider {
    color: #8b7166;
  }
}
`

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
