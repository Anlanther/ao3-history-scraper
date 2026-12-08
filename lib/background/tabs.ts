import { TAB_LOAD_TIMEOUT_MS } from "./constants"

export function waitForTab(
  tabId: number,
  predicate: (url: string) => boolean,
  timeoutMs = TAB_LOAD_TIMEOUT_MS
): Promise<chrome.tabs.Tab> {
  return new Promise((resolve, reject) => {
    let settled = false

    const cleanup = (): void => {
      if (settled) {
        return
      }

      settled = true
      clearTimeout(timer)
      chrome.tabs.onUpdated.removeListener(listener)
    }

    const finish = (tab?: chrome.tabs.Tab, error?: Error): void => {
      if (settled) {
        return
      }

      cleanup()

      if (error || !tab) {
        reject(error ?? new Error("The AO3 tab could not be read."))
      } else {
        resolve(tab)
      }
    }

    const check = (): void => {
      void chrome.tabs
        .get(tabId)
        .then((tab) => {
          const url = tab.url ?? ""

          if (tab.status === "complete" && predicate(url)) {
            finish(tab)
          }
        })
        .catch((error: unknown) => {
          finish(
            undefined,
            error instanceof Error ? error : new Error(String(error))
          )
        })
    }

    const listener = (
      updatedTabId: number,
      info: chrome.tabs.OnUpdatedInfo,
      tab: chrome.tabs.Tab
    ): void => {
      if (updatedTabId !== tabId) {
        return
      }

      if (info.status === "complete") {
        check()
        return
      }

      if (tab.url && predicate(tab.url) && tab.status === "complete") {
        finish(tab)
      }
    }

    const timer = setTimeout(() => {
      finish(undefined, new Error("Timed out while waiting for AO3 to load."))
    }, timeoutMs)

    chrome.tabs.onUpdated.addListener(listener)
    check()
  })
}

export async function closeTab(tabId: number | null): Promise<void> {
  if (tabId === null) {
    return
  }

  try {
    await chrome.tabs.remove(tabId)
  } catch {
    // The tab may already be closed.
  }
}

export async function activateTab(tabId: number): Promise<void> {
  try {
    await chrome.tabs.update(tabId, { active: true })
    const tab = await chrome.tabs.get(tabId)

    if (tab.windowId !== undefined) {
      await chrome.windows.update(tab.windowId, { focused: true })
    }
  } catch {
    // The tab may already be closed.
  }
}
