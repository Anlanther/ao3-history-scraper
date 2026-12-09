import { parseHistoryPage } from "../history-parser"
import { getMeta, patchSyncProgress, upsertWorks } from "../storage"
import { nowIso } from "../time"
import { CancelledError, SyncFailure, toSyncError } from "./errors"
import { finishCancelled, finishDone, finishError } from "./finalize"
import { fetchPage } from "./page-fetch"
import { documentLooksLikeChallenge, isErrorPage } from "./page-validation"
import {
  assertNotCancelled,
  createSyncSession,
  getActiveSession,
  setActiveSession
} from "./session"
import type { SyncSession } from "../types"
import { MAX_PAGES, randomDelay, sleepWithCancel } from "./timing"

export function startActiveHistorySync(jobId: string): void {
  const session = createSyncSession(jobId)
  setActiveSession(session)

  void runHistorySync(session)
    .catch(() => undefined)
    .finally(() => {
      if (getActiveSession() === session) {
        setActiveSession(null)
      }
    })
}

export async function runHistorySync(session: SyncSession): Promise<void> {
  const jobId = session.jobId
  const meta = await getMeta()
  const username = meta.activeUsername

  if (
    meta.sync.jobId !== jobId ||
    (meta.sync.status !== "running" && meta.sync.status !== "starting")
  ) {
    return
  }

  if (!username) {
    await finishError(jobId, {
      code: "ACCOUNT_MISMATCH",
      message: "The AO3 account could not be determined. Try syncing again.",
      retryable: true
    })
    return
  }

  let pageDoc = document
  let pageUrl = window.location.href
  let page = 1
  let worksSeen = 0
  let worksUpdated = 0
  const seenWorkIds = new Set<string>()
  const seenPageUrls = new Set<string>([pageUrl.replace(/#.*$/, "")])

  const firstParsed = parseHistoryPage(pageDoc, pageUrl)

  if (documentLooksLikeChallenge(pageDoc)) {
    await finishError(jobId, {
      code: "CLOUDFLARE",
      message:
        "AO3 needs a browser check before it can load your history. Complete the check in the opened AO3 tab, then try again.",
      retryable: true
    })
    return
  }

  if (!firstParsed.username) {
    await finishError(jobId, {
      code: "NOT_LOGGED_IN",
      message:
        "You are not logged in to AO3 in this browser. Log in and try again.",
      retryable: false
    })
    return
  }

  if (firstParsed.username.toLowerCase() !== username.toLowerCase()) {
    await finishError(jobId, {
      code: "ACCOUNT_MISMATCH",
      message: `The AO3 tab is logged in as ${firstParsed.username}, but the sync started for ${username}. Try syncing again.`,
      retryable: true
    })
    return
  }

  if (isErrorPage(pageDoc) && !firstParsed.hasHistoryList) {
    await finishError(jobId, {
      code: "UNEXPECTED_PAGE",
      message: "AO3 returned an error page instead of your history. Try again.",
      retryable: true
    })
    return
  }

  try {
    while (true) {
      assertNotCancelled(session)

      const parsed = parseHistoryPage(pageDoc, pageUrl)

      if (!parsed.username) {
        throw new SyncFailure(
          "NOT_LOGGED_IN",
          "You are no longer logged in to AO3. Log in and try again."
        )
      }

      if (parsed.username.toLowerCase() !== username.toLowerCase()) {
        throw new SyncFailure(
          "ACCOUNT_MISMATCH",
          `The AO3 tab is logged in as ${parsed.username}, but the sync started for ${username}. Try syncing again.`,
          true
        )
      }

      if (parsed.works.length === 0 && !parsed.nextPageUrl) {
        break
      }

      if (parsed.works.length > 0) {
        const newIds = parsed.works.filter(
          (work) => !seenWorkIds.has(work.workId)
        )

        if (page > 1 && newIds.length === 0) {
          break
        }

        for (const work of parsed.works) {
          seenWorkIds.add(work.workId)
        }

        const updated = await upsertWorks(
          username,
          parsed.works,
          jobId,
          nowIso()
        )

        worksSeen += parsed.works.length
        worksUpdated += updated
      }

      page = parsed.page || page

      await patchSyncProgress(jobId, {
        page,
        worksSeen,
        worksUpdated,
        heartbeatAt: nowIso()
      })

      if (!parsed.nextPageUrl || page >= MAX_PAGES) {
        break
      }

      const nextPageUrl = parsed.nextPageUrl.replace(/#.*$/, "")

      if (seenPageUrls.has(nextPageUrl)) {
        break
      }

      seenPageUrls.add(nextPageUrl)

      await sleepWithCancel(session, randomDelay())

      const fetched = await fetchPage(session, parsed.nextPageUrl)
      const nextDoc = new DOMParser().parseFromString(fetched.html, "text/html")

      if (isErrorPage(nextDoc)) {
        throw new SyncFailure(
          "UNEXPECTED_PAGE",
          "AO3 returned an error page while loading history. Try again.",
          true
        )
      }

      pageDoc = nextDoc
      pageUrl = fetched.finalUrl
      page += 1
    }

    assertNotCancelled(session)

    await finishDone(jobId, username, { page, worksSeen, worksUpdated })
  } catch (caught) {
    if (caught instanceof CancelledError || session.cancelRequested) {
      await finishCancelled(jobId)
      return
    }

    await finishError(jobId, toSyncError(caught))
  }
}
