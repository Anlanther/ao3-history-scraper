import { useEffect } from "react"

import { ErrorCard } from "./components/ErrorCard"
import { Notice } from "./components/Notice"
import { PopupActions } from "./components/PopupActions"
import { PopupHeader } from "./components/PopupHeader"
import { PopupStats } from "./components/PopupStats"
import { PopupStatus } from "./components/PopupStatus"
import { useHistorySummary } from "./hooks/useHistorySummary"
import { useNotice } from "./hooks/useNotice"
import { usePopupActions } from "./hooks/usePopupActions"
import { useStoredHistory } from "./hooks/useStoredHistory"
import "./popup.css"

export default function Popup() {
  const { notice, notifyInfo, notifyError, clearNotice } = useNotice()
  const { meta, works, loading, error, reload } = useStoredHistory()
  const { activeCount, archivedCount, totalVisits } = useHistorySummary(works)

  useEffect(() => {
    if (error) {
      notifyError(error)
    }
  }, [error, notifyError])

  const sync = meta?.sync
  const isSyncing = sync?.status === "running" || sync?.status === "starting"
  const username = meta?.activeUsername ?? null

  const {
    pendingAction,
    handlePrimary,
    handleRefreshBanners,
    handleImportFile,
    handleDownload
  } = usePopupActions({
    isSyncing,
    meta,
    works,
    reload,
    notifyInfo,
    notifyError,
    clearNotice
  })

  if (loading) {
    return (
      <main className="popup">
        <p className="status__line status__muted" role="status">
          Loading AO3 history data...
        </p>
      </main>
    )
  }

  return (
    <main className="popup">
      <PopupHeader username={username} />

      <PopupStats
        works={activeCount}
        visits={totalVisits}
        archived={archivedCount}
      />

      <PopupActions
        isSyncing={isSyncing}
        pendingAction={pendingAction}
        canDownload={works.length > 0}
        onPrimary={() => void handlePrimary()}
        onRefreshBanners={() => void handleRefreshBanners()}
        onImportFile={(event) => void handleImportFile(event)}
        onDownload={handleDownload}
      />

      <PopupStatus
        sync={sync}
        isSyncing={isSyncing}
        lastSyncedAt={meta?.lastSyncedAt ?? null}
        activeWorksCount={activeCount}
      />

      {sync?.status === "error" && sync.error && (
        <ErrorCard
          error={sync.error}
          username={username}
          tabId={sync.tabId}
          onRetry={() => void handlePrimary()}
        />
      )}

      {notice && <Notice notice={notice} />}

      <p className="footer">
        Data stays in this browser. Nothing is sent to a third-party server.
      </p>
    </main>
  )
}
