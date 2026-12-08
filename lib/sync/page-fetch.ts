import { CancelledError, SyncFailure } from "./errors"
import {
  assertReadingsRedirect,
  isCloudflareChallenge
} from "./page-validation"
import { assertNotCancelled, type SyncSession } from "./session"
import { MAX_FETCH_ATTEMPTS, retryAfterMs, sleepWithCancel } from "./timing"

export type FetchPageDeps = {
  fetchImpl?: typeof fetch
}

export async function fetchPage(
  session: SyncSession,
  url: string,
  deps: FetchPageDeps = {}
): Promise<{ html: string; finalUrl: string }> {
  const doFetch = deps.fetchImpl ?? globalThis.fetch
  let lastError: SyncFailure | null = null

  for (let attempt = 0; attempt < MAX_FETCH_ATTEMPTS; attempt += 1) {
    assertNotCancelled(session)

    const controller = new AbortController()
    session.currentAbortController = controller

    try {
      const response = await doFetch(url, {
        credentials: "include",
        headers: { Accept: "text/html" },
        signal: controller.signal
      })

      if (response.status === 429 || response.status === 503) {
        const waitMs = retryAfterMs(response) ?? 5_000 * (attempt + 1)
        lastError = new SyncFailure(
          "RATE_LIMITED",
          "AO3 asked the extension to slow down. Try again in a few minutes.",
          true
        )

        if (attempt + 1 < MAX_FETCH_ATTEMPTS) {
          await sleepWithCancel(session, waitMs)
          continue
        }

        throw lastError
      }

      if (!response.ok) {
        const errorHtml = await response.text()

        if (isCloudflareChallenge(errorHtml, response)) {
          throw new SyncFailure(
            "CLOUDFLARE",
            "AO3 needs a browser check before it can load more history. Complete the check in the opened AO3 tab, then try again.",
            true
          )
        }

        throw new SyncFailure(
          "HTTP_ERROR",
          `AO3 returned HTTP ${response.status} while loading history.`,
          true
        )
      }

      const html = await response.text()
      const finalUrl = response.url || url

      if (isCloudflareChallenge(html, response)) {
        throw new SyncFailure(
          "CLOUDFLARE",
          "AO3 needs a browser check before it can load more history. Complete the check in the opened AO3 tab, then try again.",
          true
        )
      }

      assertReadingsRedirect(finalUrl)

      return { html, finalUrl }
    } catch (caught) {
      if (caught instanceof CancelledError || session.cancelRequested) {
        throw new CancelledError()
      }

      if (caught instanceof SyncFailure) {
        lastError = caught

        if (
          caught.code === "NOT_LOGGED_IN" ||
          caught.code === "HISTORY_DISABLED"
        ) {
          throw caught
        }

        if (attempt + 1 >= MAX_FETCH_ATTEMPTS) {
          throw caught
        }

        await sleepWithCancel(session, 2_000 * (attempt + 1))
        continue
      }

      lastError = new SyncFailure(
        "NETWORK",
        caught instanceof Error
          ? caught.message
          : "A network error interrupted the sync.",
        true
      )

      if (attempt + 1 >= MAX_FETCH_ATTEMPTS) {
        throw lastError
      }

      await sleepWithCancel(session, 2_000 * (attempt + 1))
    } finally {
      if (session.currentAbortController === controller) {
        session.currentAbortController = null
      }
    }
  }

  throw (
    lastError ??
    new SyncFailure("NETWORK", "A network error interrupted the sync.", true)
  )
}
