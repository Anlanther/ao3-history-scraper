import { useState } from "react"
import type { ChangeEvent } from "react"

import type { PendingAction } from "../components/popup-types"
import { sendMessage } from "../lib/chrome"
import { buildExportFile, exportFilename } from "../lib/export"
import { formatNumber } from "../lib/format"
import type {
  CancelSyncResponse,
  ImportResponse,
  Meta,
  RefreshBannersResponse,
  StartSyncResponse,
  StoredWork
} from "../lib/types"

type PopupActionDeps = {
  isSyncing: boolean
  meta: Meta | null
  works: StoredWork[]
  reload: () => Promise<void>
  notifyInfo: (text: string) => void
  notifyError: (text: string) => void
  clearNotice: () => void
}

/**
 * Encapsulates the popup's async side effects: sync start/cancel, banner
 * refresh, JSON import, and JSON download. It also tracks which action is in
 * flight so the buttons can reflect pending state.
 */
export function usePopupActions({
  isSyncing,
  meta,
  works,
  reload,
  notifyInfo,
  notifyError,
  clearNotice
}: PopupActionDeps) {
  const [pendingAction, setPendingAction] = useState<PendingAction>(null)

  async function handlePrimary(): Promise<void> {
    clearNotice()

    if (isSyncing) {
      setPendingAction("cancel")

      try {
        const response = await sendMessage<CancelSyncResponse>({
          type: "CANCEL_SYNC"
        })

        if (response.ok) {
          notifyInfo("Sync cancelled.")
        }
      } catch (caught) {
        notifyError(
          caught instanceof Error ? caught.message : "Could not cancel sync."
        )
      } finally {
        setPendingAction(null)
        await reload()
      }

      return
    }

    setPendingAction("start")

    try {
      const response = await sendMessage<StartSyncResponse>({
        type: "START_SYNC"
      })

      if (!response.ok) {
        notifyError(response.error.message)
      }
    } catch (caught) {
      notifyError(
        caught instanceof Error ? caught.message : "Could not start sync."
      )
    } finally {
      setPendingAction(null)
      await reload()
    }
  }

  async function handleRefreshBanners(): Promise<void> {
    clearNotice()
    setPendingAction("refresh")

    try {
      const response = await sendMessage<RefreshBannersResponse>({
        type: "REFRESH_BANNERS"
      })

      if (response.updated === 0 && response.failed === 0) {
        notifyInfo(
          "No open AO3 listing tabs to refresh. Open an AO3 search or listing page and try again."
        )
      } else if (response.failed > 0) {
        notifyInfo(
          `Refreshed ${response.updated} AO3 ${
            response.updated === 1 ? "tab" : "tabs"
          }. ${response.failed} could not be updated.`
        )
      } else {
        notifyInfo(
          `Refreshed ${response.updated} AO3 ${
            response.updated === 1 ? "tab" : "tabs"
          }.`
        )
      }
    } catch (caught) {
      notifyError(
        caught instanceof Error
          ? caught.message
          : "Could not refresh the listing banners."
      )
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

    clearNotice()
    setPendingAction("import")

    try {
      const text = await file.text()
      const response = await sendMessage<ImportResponse>({
        type: "IMPORT_DATA",
        text
      })

      if (!response.ok) {
        notifyError(response.error.message)
      } else {
        notifyInfo(
          `Imported ${formatNumber(response.imported)} works for @${
            response.account
          }.`
        )
      }
    } catch (caught) {
      notifyError(
        caught instanceof Error ? caught.message : "Could not import the file."
      )
    } finally {
      setPendingAction(null)
      await reload()
    }
  }

  function handleDownload(): void {
    const username = meta?.activeUsername ?? null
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

  return {
    pendingAction,
    handlePrimary,
    handleRefreshBanners,
    handleImportFile,
    handleDownload
  }
}
