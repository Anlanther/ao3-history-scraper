import { useRef } from "react"
import type { ChangeEvent } from "react"

import type { PendingAction } from "./popup-types"

type PopupActionsProps = {
  isSyncing: boolean
  pendingAction: PendingAction
  canDownload: boolean
  onPrimary: () => void
  onRefreshBanners: () => void
  onDownload: () => void
  onImportFile: (event: ChangeEvent<HTMLInputElement>) => void
}

export function PopupActions({
  isSyncing,
  pendingAction,
  canDownload,
  onPrimary,
  onRefreshBanners,
  onDownload,
  onImportFile
}: PopupActionsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const busy = pendingAction !== null || isSyncing

  const primaryLabel = isSyncing
    ? pendingAction === "cancel"
      ? "Cancelling..."
      : "Cancel sync"
    : pendingAction === "start"
      ? "Starting sync..."
      : "Sync AO3 history"

  return (
    <section className="actions" aria-label="Actions">
      <button
        type="button"
        className={`button ${isSyncing ? "button--danger" : "button--primary"}`}
        onClick={onPrimary}
        disabled={
          (pendingAction === "start" && !isSyncing) ||
          pendingAction === "cancel" ||
          pendingAction === "refresh" ||
          pendingAction === "import"
        }
      >
        {primaryLabel}
      </button>
      <button
        type="button"
        className="button"
        onClick={onRefreshBanners}
        disabled={busy}
      >
        {pendingAction === "refresh"
          ? "Refreshing banners..."
          : "Refresh listing banners"}
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={onImportFile}
      />
      <div className="actions__row">
        <button
          type="button"
          className="button button--ghost button--icon"
          onClick={onDownload}
          disabled={!canDownload || pendingAction !== null}
          aria-label="Download JSON"
          title="Download JSON"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 3v12" />
            <path d="m7 10 5 5 5-5" />
            <path d="M5 21h14" />
          </svg>
        </button>
        <button
          type="button"
          className="button button--ghost button--icon"
          onClick={() => fileInputRef.current?.click()}
          disabled={busy}
          aria-label={pendingAction === "import" ? "Importing…" : "Import JSON"}
          title={pendingAction === "import" ? "Importing…" : "Import JSON"}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 21V9" />
            <path d="m7 14 5-5 5 5" />
            <path d="M5 3h14" />
          </svg>
        </button>
      </div>
    </section>
  )
}
