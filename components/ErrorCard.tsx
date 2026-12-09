import { focusTab, openTab } from "../lib/chrome"
import type { SyncError } from "../lib/types"

type ErrorCardProps = {
  error: SyncError
  username: string | null
  tabId: number | null
  onRetry: () => void
}

export function ErrorCard({ error, username, tabId, onRetry }: ErrorCardProps) {
  const preferencesUrl = username
    ? `https://archiveofourown.org/users/${encodeURIComponent(
        username
      )}/preferences`
    : "https://archiveofourown.org/users/login"

  return (
    <section className="error-card" role="alert">
      <p className="error-card__title">Sync could not finish</p>
      <p className="error-card__message">{error.message}</p>
      <div className="error-card__actions">
        {error.code === "NOT_LOGGED_IN" && (
          <button
            type="button"
            className="error-card__button"
            onClick={() => openTab("https://archiveofourown.org/users/login")}
          >
            Open AO3 login
          </button>
        )}
        {error.code === "HISTORY_DISABLED" && (
          <button
            type="button"
            className="error-card__button"
            onClick={() => openTab(preferencesUrl)}
          >
            Open preferences
          </button>
        )}
        {error.code === "CLOUDFLARE" && (
          <button
            type="button"
            className="error-card__button"
            onClick={() => {
              if (tabId !== null) {
                focusTab(tabId)
                return
              }

              openTab(`https://archiveofourown.org/`)
            }}
          >
            Open AO3 tab
          </button>
        )}
        <button type="button" className="error-card__button" onClick={onRetry}>
          Retry sync
        </button>
      </div>
    </section>
  )
}
