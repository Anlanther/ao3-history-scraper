import { failSync, getMeta, markUnseenWorks, updateMeta } from "../storage"
import { nowIso } from "../time"
import type { SyncError, SyncFinishedMessage } from "../types"

type SyncCounts = {
  page: number
  worksSeen: number
  worksUpdated: number
}

async function sendFinished(
  jobId: string,
  status: "done" | "error" | "cancelled",
  keepTabOpen: boolean
): Promise<void> {
  const message: SyncFinishedMessage = {
    type: "SYNC_FINISHED",
    jobId,
    status,
    keepTabOpen
  }

  try {
    await chrome.runtime.sendMessage(message)
  } catch {
    // The background worker may be asleep or the tab may be closing.
  }
}

export async function finishCancelled(jobId: string): Promise<void> {
  const now = nowIso()

  await updateMeta((meta) => {
    if (
      meta.sync.jobId !== jobId ||
      (meta.sync.status !== "running" && meta.sync.status !== "starting")
    ) {
      return meta
    }

    return {
      ...meta,
      sync: {
        ...meta.sync,
        status: "cancelled",
        finishedAt: now,
        heartbeatAt: now,
        error: null
      }
    }
  })

  await sendFinished(jobId, "cancelled", false)
}

export async function finishError(
  jobId: string,
  error: SyncError
): Promise<void> {
  await failSync(jobId, error)
  await sendFinished(jobId, "error", error.code === "CLOUDFLARE")
}

export async function finishDone(
  jobId: string,
  username: string,
  counts: SyncCounts
): Promise<void> {
  const beforeFinish = await getMeta()

  if (
    beforeFinish.sync.jobId !== jobId ||
    beforeFinish.sync.status !== "running"
  ) {
    return
  }

  const finishedAt = nowIso()
  const removed = await markUnseenWorks(username, jobId, finishedAt)

  const finalMeta = await updateMeta((current) => {
    if (current.sync.jobId !== jobId || current.sync.status !== "running") {
      return current
    }

    return {
      ...current,
      activeUsername: username,
      lastSyncedAt: finishedAt,
      sync: {
        ...current.sync,
        status: "done",
        page: counts.page,
        worksSeen: counts.worksSeen,
        worksUpdated: counts.worksUpdated + removed,
        finishedAt,
        heartbeatAt: finishedAt,
        error: null
      }
    }
  })

  if (finalMeta.sync.jobId !== jobId || finalMeta.sync.status !== "done") {
    return
  }

  await sendFinished(jobId, "done", false)
}
