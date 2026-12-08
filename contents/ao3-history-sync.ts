import type { PlasmoCSConfig } from "plasmo"

import { clearJobHash, getJobIdFromHash } from "../lib/sync/job-hash"
import { startActiveHistorySync } from "../lib/sync/run-sync"
import { cancelActiveSession } from "../lib/sync/session"

export const config: PlasmoCSConfig = {
  matches: ["https://archiveofourown.org/users/*/readings*"],
  run_at: "document_idle"
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "SYNC_CANCEL" || typeof message.jobId !== "string") {
    return false
  }

  if (cancelActiveSession(message.jobId)) {
    sendResponse({ ok: true })
  }

  return false
})

const jobId = getJobIdFromHash()

if (jobId) {
  clearJobHash()
  startActiveHistorySync(jobId)
}
