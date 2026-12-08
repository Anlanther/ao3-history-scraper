import { ensureMeta } from "../storage"
import type { ExtensionMessage } from "../types"
import { handleMessage } from "./messages"
import { recoverInterruptedSync, registerTabListeners } from "./sync-lifecycle"

function initialize(): void {
  void ensureMeta()
    .then(() => recoverInterruptedSync())
    .catch(() => undefined)
}

export function registerBackground(): void {
  chrome.runtime.onMessage.addListener(
    (message: ExtensionMessage, _sender, sendResponse) => {
      const result = handleMessage(message)

      if (!result) {
        return false
      }

      void result.then(sendResponse)

      return true
    }
  )

  registerTabListeners()
  chrome.runtime.onInstalled.addListener(initialize)
}
