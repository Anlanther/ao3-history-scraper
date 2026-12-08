import { getMeta, patchSyncState } from "../storage"
import { nowIso } from "../time"
import type { CancelSyncResponse } from "../types"
import { cancelledJobs, isSyncActive } from "./state"
import { closeTab } from "./tabs"

export async function cancelSync(): Promise<CancelSyncResponse> {
  const meta = await getMeta()

  if (!isSyncActive(meta.sync.status) || !meta.sync.jobId) {
    return { ok: false }
  }

  const { jobId, tabId } = meta.sync

  cancelledJobs.add(jobId)

  await patchSyncState({
    status: "cancelled",
    finishedAt: nowIso(),
    error: null,
    tabId: null
  })

  if (tabId !== null) {
    void chrome.tabs
      .sendMessage(tabId, { type: "SYNC_CANCEL", jobId })
      .catch(() => undefined)
    await closeTab(tabId)
  }

  return { ok: true }
}
