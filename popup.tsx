import { useCallback, useEffect, useRef, useState } from "react"
import type { ChangeEvent } from "react"

import { buildExportFile, exportFilename } from "./lib/export"
import { getAllWorks, getMeta, META_KEY, WORK_KEY_PREFIX } from "./lib/storage"
import type {
  CancelSyncResponse,
  ExtensionMessage,
  ImportResponse,
  Meta,
  RefreshBannersResponse,
  StartSyncResponse,
  StoredWork,
  SyncError
} from "./lib/types"
import "./popup.css"

function sendMessage<T>(message: ExtensionMessage): Promise<T> {
  return chrome.runtime.sendMessage(message) as Promise<T>
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat().format(value)
}

function formatDate(value: string | null): string {
  if (!value) {
    return "Never"
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return "Unknown"
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date)
}

function openTab(url: string): void {
  void chrome.tabs.create({ url })
}

function focusTab(tabId: number | null): void {
  if (tabId === null) {
    return
  }

  void chrome.tabs
    .update(tabId, { active: true })
    .then(() => chrome.tabs.get(tabId))
    .then((tab) => {
      if (tab.windowId !== undefined) {
        return chrome.windows.update(tab.windowId, { focused: true })
      }

      return undefined
    })
    .catch(() => undefined)
}

type Notice = {
  tone: "info" | "error"
  text: string
}

type ErrorCardProps = {
  error: SyncError
  username: string | null
  tabId: number | null
  onRetry: () => void
}

function ErrorCard({ error, username, tabId, onRetry }: ErrorCardProps) {
  const preferencesUrl = username
    ? `https://archiveofourown.org/users/${encodeURIComponent(
        username
      )}/preferences`
    : "https://archiveofourown.org/users/login"

  return (
    <section className="error-card" role="alert">
      <p className="error-card__title">Sync could not finish</p>
      <p className="error-card__message">{error.message}</p>
      <div className="error-card__actions">
        {error.code === "NOT_LOGGED_IN" && (
          <button
            type="button"
            className="error-card__button"
            onClick={() => openTab("https://archiveofourown.org/users/login")}
          >
            Open AO3 login
          </button>
        )}
        {error.code === "HISTORY_DISABLED" && (
          <button
            type="button"
            className="error-card__button"
            onClick={() => openTab(preferencesUrl)}
          >
            Open preferences
          </button>
        )}
        {error.code === "CLOUDFLARE" && (
          <button
            type="button"
            className="error-card__button"
            onClick={() => {
              if (tabId !== null) {
                focusTab(tabId)
                return
              }

              openTab(`https://archiveofourown.org/`)
            }}
          >
            Open AO3 tab
          </button>
        )}
        <button type="button" className="error-card__button" onClick={onRetry}>
          Retry sync
        </button>
      </div>
    </section>
  )
}

type StatProps = {
  value: string
  label: string
}

function Stat({ value, label }: StatProps) {
  return (
    <div className="stat">
      <span className="stat__value">{value}</span>
      <span className="stat__label">{label}</span>
    </div>
  )
}

export default function Popup() {
  const [meta, setMeta] = useState<Meta | null>(null)
  const [works, setWorks] = useState<StoredWork[]>([])
  const [loading, setLoading] = useState(true)
  const [pendingAction, setPendingAction] = useState<
    "start" | "cancel" | "refresh" | "import" | null
  >(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const loadData = useCallback(async () => {
    try {
      const nextMeta = await getMeta()
      const nextWorks = nextMeta.activeUsername
        ? await getAllWorks(nextMeta.activeUsername)
        : []

      setMeta(nextMeta)
      setWorks(nextWorks)
    } catch (caught) {
      setNotice({
        tone: "error",
        text:
          caught instanceof Error
            ? caught.message
            : "Could not read extension storage."
      })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  useEffect(() => {
    let timer: number | undefined

    const listener = (
      changes: Record<string, chrome.storage.StorageChange>,
      areaName: string
    ): void => {
      if (areaName !== "local") {
        return
      }

      const relevant =
        Object.hasOwn(changes, META_KEY) ||
        Object.keys(changes).some((key) => key.startsWith(WORK_KEY_PREFIX))

      if (!relevant) {
        return
      }

      if (timer !== undefined) {
        window.clearTimeout(timer)
      }

      timer = window.setTimeout(() => {
        void loadData()
      }, 150)
    }

    chrome.storage.onChanged.addListener(listener)

    return () => {
      if (timer !== undefined) {
        window.clearTimeout(timer)
      }

      chrome.storage.onChanged.removeListener(listener)
    }
  }, [loadData])

  useEffect(() => {
    if (!notice) {
      return
    }

    const timer = window.setTimeout(() => setNotice(null), 7000)

    return () => window.clearTimeout(timer)
  }, [notice])

  const sync = meta?.sync
  const isSyncing = sync?.status === "running" || sync?.status === "starting"
  const activeWorks = works.filter((work) => work.inLatestHistory)
  const archivedCount = works.length - activeWorks.length
  const totalVisits = activeWorks.reduce(
    (total, work) => total + work.visitCount,
    0
  )
  const username = meta?.activeUsername ?? null

  async function handlePrimary(): Promise<void> {
    setNotice(null)

    if (isSyncing) {
      setPendingAction("cancel")

      try {
        const response = await sendMessage<CancelSyncResponse>({
          type: "CANCEL_SYNC"
        })

        if (response.ok) {
          setNotice({ tone: "info", text: "Sync cancelled." })
        }
      } catch (caught) {
        setNotice({
          tone: "error",
          text:
            caught instanceof Error ? caught.message : "Could not cancel sync."
        })
      } finally {
        setPendingAction(null)
        await loadData()
      }

      return
    }

    setPendingAction("start")

    try {
      const response = await sendMessage<StartSyncResponse>({
        type: "START_SYNC"
      })

      if (!response.ok) {
        setNotice({ tone: "error", text: response.error.message })
      }
    } catch (caught) {
      setNotice({
        tone: "error",
        text: caught instanceof Error ? caught.message : "Could not start sync."
      })
    } finally {
      setPendingAction(null)
      await loadData()
    }
  }

  async function handleRefreshBanners(): Promise<void> {
    setNotice(null)
    setPendingAction("refresh")

    try {
      const response = await sendMessage<RefreshBannersResponse>({
        type: "REFRESH_BANNERS"
      })

      if (response.updated === 0 && response.failed === 0) {
        setNotice({
          tone: "info",
          text: "No open AO3 fic or listing tabs to refresh. Open an AO3 fic or search page and try again."
        })
      } else if (response.failed > 0) {
        setNotice({
          tone: "info",
          text: `Refreshed ${response.updated} AO3 ${
            response.updated === 1 ? "tab" : "tabs"
          }. ${response.failed} could not be updated.`
        })
      } else {
        setNotice({
          tone: "info",
          text: `Refreshed ${response.updated} AO3 ${
            response.updated === 1 ? "tab" : "tabs"
          }.`
        })
      }
    } catch (caught) {
      setNotice({
        tone: "error",
        text:
          caught instanceof Error
            ? caught.message
            : "Could not refresh the fic banners."
      })
    } finally {
      setPendingAction(null)
    }
  }

  async function handleImportFile(
    event: ChangeEvent<HTMLInputElement>
  ): Promise<void> {
    const file = event.target.files?.[0]
    event.target.value = ""

    if (!file) {
      return
    }

    setNotice(null)
    setPendingAction("import")

    try {
      const text = await file.text()
      const response = await sendMessage<ImportResponse>({
        type: "IMPORT_DATA",
        text
      })

      if (!response.ok) {
        setNotice({ tone: "error", text: response.error.message })
      } else {
        setNotice({
          tone: "info",
          text: `Imported ${formatNumber(
            response.imported
          )} works for @${response.account}.`
        })
      }
    } catch (caught) {
      setNotice({
        tone: "error",
        text:
          caught instanceof Error
            ? caught.message
            : "Could not import the file."
      })
    } finally {
      setPendingAction(null)
      await loadData()
    }
  }

  function handleDownload(): void {
    const file = buildExportFile({
      username,
      works,
      lastSyncedAt: meta?.lastSyncedAt ?? null,
      extensionVersion: chrome.runtime.getManifest().version
    })
    const blob = new Blob([JSON.stringify(file, null, 2)], {
      type: "application/json"
    })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement("a")

    anchor.href = url
    anchor.download = exportFilename(username)
    document.body.append(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  if (loading) {
    return (
      <main className="popup">
        <p className="status__line status__muted" role="status">
          Loading AO3 history data...
        </p>
      </main>
    )
  }

  const primaryLabel = isSyncing
    ? pendingAction === "cancel"
      ? "Cancelling..."
      : "Cancel sync"
    : pendingAction === "start"
      ? "Starting sync..."
      : "Sync AO3 history"

  return (
    <main className="popup">
      <header className="popup__header">
        <div className="popup__mark" aria-hidden="true">
          AO3
        </div>
        <div>
          <h1 className="popup__title">History Scraper</h1>
          <p className="popup__account">
            {username ? `@${username}` : "No AO3 account connected yet"}
          </p>
        </div>
      </header>

      <section className="stats" aria-label="History summary">
        <Stat value={formatNumber(activeWorks.length)} label="Works" />
        <Stat value={formatNumber(totalVisits)} label="Visits" />
        <Stat value={formatNumber(archivedCount)} label="Archived" />
      </section>

      <section className="actions" aria-label="Actions">
        <button
          type="button"
          className={`button ${
            isSyncing ? "button--danger" : "button--primary"
          }`}
          onClick={() => void handlePrimary()}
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
          onClick={() => void handleRefreshBanners()}
          disabled={pendingAction !== null || isSyncing}
        >
          {pendingAction === "refresh"
            ? "Refreshing banners..."
            : "Refresh fic banners"}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(event) => void handleImportFile(event)}
        />
        <div className="actions__row">
          <button
            type="button"
            className="button button--ghost button--icon"
            onClick={handleDownload}
            disabled={works.length === 0 || pendingAction !== null}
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
            disabled={pendingAction !== null || isSyncing}
            aria-label={
              pendingAction === "import" ? "Importing…" : "Import JSON"
            }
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

      <section className="status" aria-live="polite">
        <p className="status__line">
          <span className="status__muted">Last sync: </span>
          {formatDate(meta?.lastSyncedAt ?? null)}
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
        {activeWorks.length === 0 && !isSyncing && (
          <p className="status__line status__muted">
            No history data yet. Log in to AO3 and run a sync.
          </p>
        )}
      </section>

      {sync?.status === "error" && sync.error && (
        <ErrorCard
          error={sync.error}
          username={username}
          tabId={sync.tabId}
          onRetry={() => void handlePrimary()}
        />
      )}

      {notice && (
        <p
          className={`notice ${notice.tone === "error" ? "notice--error" : ""}`}
          role="status"
        >
          {notice.text}
        </p>
      )}

      <p className="footer">
        Data stays in this browser. Nothing is sent to a third-party server.
      </p>
    </main>
  )
}
