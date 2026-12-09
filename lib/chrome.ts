import type { ExtensionMessage } from "./types"

export function sendMessage<T>(message: ExtensionMessage): Promise<T> {
  return chrome.runtime.sendMessage(message) as Promise<T>
}

export function openTab(url: string): void {
  void chrome.tabs.create({ url })
}

export function focusTab(tabId: number | null): void {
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
