import type { PlasmoCSConfig } from "plasmo"
import { createRoot, type Root } from "react-dom/client"

import { HistoryBanner, BANNER_STYLES } from "../components/HistoryBanner"
import { getMeta, getWork, META_KEY, workStorageKey } from "../lib/storage"
import { applyBannerTheme } from "../lib/theme"
import type { StoredWork } from "../lib/types"

// Plasmo reads `config.matches` statically, so the literals must stay here.
// Keep in sync with WORK_BANNER_MATCHES in lib/banner-matches.ts.
export const config: PlasmoCSConfig = {
  matches: ["https://archiveofourown.org/works/*"],
  run_at: "document_idle"
}

const HOST_ATTRIBUTE = "data-ao3hs-banner-host"
const WORK_PATH_RE =
  /^\/(?:collections\/[^/]+\/)?works\/(\d+)(?:\/chapters\/\d+)?\/?$/

let host: HTMLDivElement | null = null
let root: Root | null = null
let currentKey: string | null = null

function getWorkId(): string | null {
  return window.location.pathname.match(WORK_PATH_RE)?.[1] ?? null
}

function ensureHost(): HTMLDivElement | null {
  if (host && host.isConnected) {
    return host
  }

  const work = document.querySelector("#main .work")

  if (!work?.parentElement) {
    return null
  }

  host = document.createElement("div")
  host.setAttribute(HOST_ATTRIBUTE, "true")

  const shadow = host.attachShadow({ mode: "open" })
  const style = document.createElement("style")
  const mountPoint = document.createElement("div")

  style.textContent = BANNER_STYLES
  shadow.append(style, mountPoint)

  work.parentElement.insertBefore(host, work)

  root = createRoot(mountPoint)
  applyBannerTheme(host)

  return host
}

function removeBanner(): void {
  root?.unmount()
  root = null

  if (host) {
    host.remove()
    host = null
  }

  currentKey = null
}

function renderWork(work: StoredWork): void {
  const container = ensureHost()

  if (!container || !root) {
    return
  }

  applyBannerTheme(container)
  root.render(<HistoryBanner work={work} />)
}

async function refresh(): Promise<void> {
  const workId = getWorkId()

  if (!workId) {
    removeBanner()
    return
  }

  const meta = await getMeta()
  const username = meta.activeUsername

  if (!username) {
    removeBanner()
    return
  }

  currentKey = workStorageKey(username, workId)
  const work = await getWork(username, workId)

  if (!work || work.visitCount < 1 || !work.inLatestHistory) {
    removeBanner()
    return
  }

  renderWork(work)
}

const existing = document.querySelector(`[${HOST_ATTRIBUTE}]`)

if (existing) {
  existing.remove()
}

void refresh()

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "local") {
    return
  }

  if (changes[META_KEY] || (currentKey && changes[currentKey])) {
    void refresh()
  }
})

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "REFRESH_BANNERS") {
    return false
  }

  void refresh()
    .then(() => sendResponse({ ok: true }))
    .catch(() => sendResponse({ ok: false }))

  return true
})
