import { failSync, getMeta, patchSyncState } from "../storage"
import { nowIso } from "../time"
import type { SyncFinishedMessage } from "../types"
import { classifyUnexpectedPage, makeError } from "./errors"
import { isSyncActive } from "./state"
import { activateTab, closeTab } from "./tabs"
import { isReadingsUrl } from "./url"

export async function handleSyncFinished(
  message: SyncFinishedMessage
): Promise<void> {
  const meta = await getMeta()

  if (meta.sync.jobId !== message.jobId) {
    return
  }

  const tabId = meta.sync.tabId

  if (message.keepTabOpen) {
    if (tabId !== null) {
      await activateTab(tabId)
    }

    return
  }

  await closeTab(tabId)
  await patchSyncState({ tabId: null })
}

export async function recoverInterruptedSync(): Promise<void> {
  const meta = await getMeta()

  if (!isSyncActive(meta.sync.status) || !meta.sync.jobId) {
    return
  }

  const heartbeat = meta.sync.heartbeatAt
    ? Date.parse(meta.sync.heartbeatAt)
    : Number.NaN
  const isStale =
    Number.isFinite(heartbeat) && Date.now() - heartbeat > 3 * 60 * 1000
  let tabExists = false

  if (meta.sync.tabId !== null) {
    try {
      await chrome.tabs.get(meta.sync.tabId)
      tabExists = true
    } catch {
      tabExists = false
    }
  }

  if (tabExists && !isStale) {
    return
  }

  if (tabExists && meta.sync.tabId !== null) {
    await closeTab(meta.sync.tabId)
  }

  await patchSyncState({
    status: "error",
    error: makeError(
      "TAB_CLOSED",
      "The previous sync was interrupted. Run it again.",
      true
    ),
    finishedAt: nowIso(),
    tabId: null
  })
}

export function registerTabListeners(): void {
  chrome.tabs.onRemoved.addListener((tabId) => {
    void (async () => {
      const meta = await getMeta()

      if (meta.sync.tabId !== tabId || !isSyncActive(meta.sync.status)) {
        return
      }

      await patchSyncState({
        status: "error",
        error: makeError(
          "TAB_CLOSED",
          "The AO3 sync tab was closed before the sync finished.",
          true
        ),
        finishedAt: nowIso(),
        tabId: null
      })
    })()
  })

  chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
    const nextUrl = changeInfo.url

    if (!nextUrl) {
      return
    }

    void (async () => {
      const meta = await getMeta()

      if (
        meta.sync.tabId !== tabId ||
        meta.sync.status !== "running" ||
        !meta.activeUsername ||
        !meta.sync.jobId
      ) {
        return
      }

      if (!isReadingsUrl(nextUrl, meta.activeUsername)) {
        const error = classifyUnexpectedPage(nextUrl)
        await failSync(meta.sync.jobId, error)
      }
    })()
  })
}
