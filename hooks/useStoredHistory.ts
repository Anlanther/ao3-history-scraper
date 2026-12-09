import { useCallback, useEffect, useState } from "react"

import { getAllWorks, getMeta, META_KEY, WORK_KEY_PREFIX } from "../lib/storage"
import type { Meta, StoredWork } from "../lib/types"

type StoredHistory = {
  meta: Meta | null
  works: StoredWork[]
  loading: boolean
  error: string | null
  reload: () => Promise<void>
}

/**
 * Loads the active account's metadata and works, then keeps them in sync with
 * storage changes made elsewhere (the background worker or other popups).
 */
export function useStoredHistory(): StoredHistory {
  const [meta, setMeta] = useState<Meta | null>(null)
  const [works, setWorks] = useState<StoredWork[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    try {
      const nextMeta = await getMeta()
      const nextWorks = nextMeta.activeUsername
        ? await getAllWorks(nextMeta.activeUsername)
        : []

      setMeta(nextMeta)
      setWorks(nextWorks)
      setError(null)
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not read extension storage."
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  useEffect(() => {
    let timer: number | undefined

    const listener = (
      changes: Record<string, chrome.storage.StorageChange>,
      areaName: string
    ): void => {
      if (areaName !== "local") {
        return
      }

      const relevant =
        Object.hasOwn(changes, META_KEY) ||
        Object.keys(changes).some((key) => key.startsWith(WORK_KEY_PREFIX))

      if (!relevant) {
        return
      }

      if (timer !== undefined) {
        window.clearTimeout(timer)
      }

      timer = window.setTimeout(() => {
        void reload()
      }, 150)
    }

    chrome.storage.onChanged.addListener(listener)

    return () => {
      if (timer !== undefined) {
        window.clearTimeout(timer)
      }

      chrome.storage.onChanged.removeListener(listener)
    }
  }, [reload])

  return { meta, works, loading, error, reload }
}
