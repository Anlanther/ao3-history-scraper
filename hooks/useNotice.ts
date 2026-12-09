import { useCallback, useEffect, useState } from "react"

import type { Notice } from "../components/popup-types"

const NOTICE_TIMEOUT_MS = 7000

/**
 * Owns the transient notice shown under the popup actions.
 *
 * A notice clears itself after a short delay and whenever a new one replaces it.
 */
export function useNotice() {
  const [notice, setNotice] = useState<Notice | null>(null)

  useEffect(() => {
    if (!notice) {
      return
    }

    const timer = window.setTimeout(() => setNotice(null), NOTICE_TIMEOUT_MS)

    return () => window.clearTimeout(timer)
  }, [notice])

  const notifyInfo = useCallback(
    (text: string) => setNotice({ tone: "info", text }),
    []
  )
  const notifyError = useCallback(
    (text: string) => setNotice({ tone: "error", text }),
    []
  )
  const clearNotice = useCallback(() => setNotice(null), [])

  return { notice, notifyInfo, notifyError, clearNotice }
}
