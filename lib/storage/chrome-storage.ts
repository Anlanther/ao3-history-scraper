function getRuntimeError(): Error | null {
  const message = chrome.runtime.lastError?.message

  return message ? new Error(message) : null
}

export function storageGet<T>(
  keys: string | string[] | null = null
): Promise<T> {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(keys, (items) => {
      const error = getRuntimeError()

      if (error) {
        reject(error)
        return
      }

      resolve(items as T)
    })
  })
}

export function storageSet(items: Record<string, unknown>): Promise<void> {
  return new Promise((resolve, reject) => {
    chrome.storage.local.set(items, () => {
      const error = getRuntimeError()

      if (error) {
        reject(error)
        return
      }

      resolve()
    })
  })
}

export function storageRemove(keys: string | string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    chrome.storage.local.remove(keys, () => {
      const error = getRuntimeError()

      if (error) {
        reject(error)
        return
      }

      resolve()
    })
  })
}
