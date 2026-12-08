import { failSync, getMeta, patchSyncState, updateMeta } from "../storage"
import { nowIso } from "../time"
import type { StartSyncResponse } from "../types"
import { detectAccount } from "./account"
import { AO3_ORIGIN } from "./constants"
import { classifyUnexpectedPage, makeError } from "./errors"
import {
  acquireStartLock,
  cancelledJobs,
  isSyncActive,
  releaseStartLock
} from "./state"
import { activateTab, closeTab, waitForTab } from "./tabs"
import { isReadingsUrl, readingsPathFor } from "./url"

async function startSyncInternal(): Promise<StartSyncResponse> {
  const currentMeta = await getMeta()

  if (isSyncActive(currentMeta.sync.status)) {
    return {
      ok: false,
      error: makeError("BUSY", "A history sync is already running.")
    }
  }

  const jobId = crypto.randomUUID()
  const startedAt = nowIso()

  await patchSyncState({
    status: "starting",
    jobId,
    tabId: null,
    page: 0,
    worksSeen: 0,
    worksUpdated: 0,
    startedAt,
    heartbeatAt: startedAt,
    finishedAt: null,
    error: null
  })

  let tabId: number | null = null

  try {
    const tab = await chrome.tabs.create({
      url: `${AO3_ORIGIN}/`,
      active: false
    })
    tabId = tab.id ?? null

    if (tabId === null) {
      throw new Error("Could not create the AO3 sync tab.")
    }

    await patchSyncState({ tabId })
    await waitForTab(tabId, (url) => url.startsWith(AO3_ORIGIN))

    if (cancelledJobs.has(jobId)) {
      const error = makeError("CANCELLED", "The sync was cancelled.")
      await failSync(jobId, error, false)
      await closeTab(tabId)
      return { ok: false, error }
    }

    const account = await detectAccount(tabId)

    if (account.challenge) {
      const error = makeError(
        "CLOUDFLARE",
        "AO3 needs a browser check before it can load your history. Complete the check in the opened AO3 tab, then try again.",
        true
      )
      await failSync(jobId, error)
      await activateTab(tabId)
      return { ok: false, error }
    }

    if (!account.username) {
      const error = makeError(
        "NOT_LOGGED_IN",
        "Log in to AO3 in this browser, then try again."
      )
      await failSync(jobId, error, false)
      await closeTab(tabId)
      return { ok: false, error }
    }

    const username = account.username
    const runningAt = nowIso()

    await updateMeta((meta) => ({
      ...meta,
      activeUsername: username,
      sync: {
        ...meta.sync,
        status: "running",
        startedAt: runningAt,
        heartbeatAt: runningAt,
        page: 0,
        worksSeen: 0,
        worksUpdated: 0,
        error: null
      }
    }))

    const readingsUrl = `${AO3_ORIGIN}${readingsPathFor(
      username
    )}#ao3hs-job=${encodeURIComponent(jobId)}`

    await chrome.tabs.update(tabId, { url: readingsUrl })
    const loadedTab = await waitForTab(tabId, (url) => {
      try {
        return new URL(url).pathname !== "/"
      } catch {
        return false
      }
    })

    if (cancelledJobs.has(jobId)) {
      const error = makeError("CANCELLED", "The sync was cancelled.")
      await failSync(jobId, error, false)
      await closeTab(tabId)
      return { ok: false, error }
    }

    const finalUrl = loadedTab.url ?? ""

    if (!isReadingsUrl(finalUrl, username)) {
      const error = classifyUnexpectedPage(finalUrl)
      await failSync(jobId, error, false)
      await closeTab(tabId)
      return { ok: false, error }
    }

    return { ok: true, jobId }
  } catch (caught) {
    const metaAfterFailure = await getMeta()

    if (
      metaAfterFailure.sync.jobId === jobId &&
      metaAfterFailure.sync.status === "done"
    ) {
      return { ok: true, jobId }
    }

    if (
      metaAfterFailure.sync.jobId === jobId &&
      metaAfterFailure.sync.status === "cancelled"
    ) {
      return {
        ok: false,
        error: makeError("CANCELLED", "The sync was cancelled.")
      }
    }

    if (
      metaAfterFailure.sync.jobId === jobId &&
      metaAfterFailure.sync.status === "error" &&
      metaAfterFailure.sync.error
    ) {
      return { ok: false, error: metaAfterFailure.sync.error }
    }

    const error = makeError(
      "UNKNOWN",
      caught instanceof Error ? caught.message : String(caught),
      true
    )

    await failSync(jobId, error, false)
    await closeTab(tabId)

    return { ok: false, error }
  } finally {
    cancelledJobs.delete(jobId)
  }
}

export async function startSync(): Promise<StartSyncResponse> {
  if (!acquireStartLock()) {
    return {
      ok: false,
      error: makeError("BUSY", "A history sync is already starting.")
    }
  }

  try {
    return await startSyncInternal()
  } finally {
    releaseStartLock()
  }
}
