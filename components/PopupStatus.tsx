import { formatDate, formatNumber } from "../lib/format"
import type { SyncState } from "../lib/types"

type PopupStatusProps = {
  sync: SyncState | undefined
  isSyncing: boolean
  lastSyncedAt: string | null
  activeWorksCount: number
}

export function PopupStatus({
  sync,
  isSyncing,
  lastSyncedAt,
  activeWorksCount
}: PopupStatusProps) {
  return (
    <section className="status" aria-live="polite">
      <p className="status__line">
        <span className="status__muted">Last sync: </span>
        {formatDate(lastSyncedAt)}
      </p>
      {isSyncing && (
        <div className="progress">
          <span className="progress__dot" aria-hidden="true" />
          <span>
            {sync?.status === "starting"
              ? "Connecting to AO3..."
              : `Page ${Math.max(sync?.page ?? 1, 1)} · ${formatNumber(
                  sync?.worksSeen ?? 0
                )} works processed`}
          </span>
        </div>
      )}
      {sync?.status === "cancelled" && (
        <p className="status__line status__muted">
          The last sync was cancelled.
        </p>
      )}
      {activeWorksCount === 0 && !isSyncing && (
        <p className="status__line status__muted">
          No history data yet. Log in to AO3 and run a sync.
        </p>
      )}
    </section>
  )
}
