import type { PlasmoCSConfig } from "plasmo"
import { createRoot, type Root } from "react-dom/client"

import bannerStyles from "data-text:~/components/HistoryBanner.css"

import { HistoryBanner } from "../components/HistoryBanner"
import {
  applyBannerTheme,
  findListingBlurbs,
  workIdFromBlurb
} from "../lib/banners"
import { getAllWorks, getMeta, META_KEY, WORK_KEY_PREFIX } from "../lib/storage"
import type { StoredWork } from "../lib/types"

// Plasmo reads `config.matches` statically, so the literals must stay here.
// Keep in sync with LISTING_BANNER_MATCHES in lib/banners.ts.
export const config: PlasmoCSConfig = {
  matches: [
    "https://archiveofourown.org/works",
    "https://archiveofourown.org/tags/*",
    "https://archiveofourown.org/users/*/works",
    "https://archiveofourown.org/users/*/bookmarks",
    "https://archiveofourown.org/collections/*/works",
    "https://archiveofourown.org/series/*"
  ],
  run_at: "document_idle"
}

const HOST_ATTRIBUTE = "data-ao3hs-listing-host"

type Mount = {
  host: HTMLDivElement
  root: Root
}

const mounts: Mount[] = []
let refreshing = false
let pending = false
let timer: number | undefined

function unmountAll(): void {
  for (const { root, host } of mounts) {
    root.unmount()
    host.remove()
  }

  mounts.length = 0
}

function insertHost(blurb: HTMLElement): Mount {
  const host = document.createElement("div")
  host.setAttribute(HOST_ATTRIBUTE, "true")
  host.classList.add("ao3hs-inline")

  const shadow = host.attachShadow({ mode: "open" })
  const style = document.createElement("style")
  const inner = document.createElement("div")

  style.textContent = bannerStyles
  shadow.append(style, inner)

  const header = blurb.querySelector<HTMLElement>(":scope > .header")

  if (header?.parentElement) {
    header.before(host)
  } else {
    blurb.insertBefore(host, blurb.firstChild)
  }

  const root = createRoot(inner)
  applyBannerTheme(host)

  return { host, root }
}

function isQualifying(work: StoredWork | undefined): work is StoredWork {
  return Boolean(work && work.visitCount >= 1 && work.inLatestHistory)
}

async function refresh(): Promise<void> {
  if (refreshing) {
    pending = true
    return
  }

  refreshing = true

  try {
    const meta = await getMeta()
    const username = meta.activeUsername

    unmountAll()

    if (!username) {
      return
    }

    const works = await getAllWorks(username)
    const byId = new Map(works.map((work) => [work.workId, work]))

    for (const blurb of findListingBlurbs()) {
      const workId = workIdFromBlurb(blurb)

      if (!workId) {
        continue
      }

      const work = byId.get(workId)

      if (!isQualifying(work)) {
        continue
      }

      const mount = insertHost(blurb)
      mounts.push(mount)
      mount.root.render(<HistoryBanner work={work} compact />)
    }
  } finally {
    refreshing = false

    if (pending) {
      pending = false
      void refresh()
    }
  }
}

function scheduleRefresh(): void {
  if (timer !== undefined) {
    window.clearTimeout(timer)
  }

  timer = window.setTimeout(() => {
    void refresh()
  }, 150)
}

for (const existing of document.querySelectorAll(`[${HOST_ATTRIBUTE}]`)) {
  existing.remove()
}

void refresh()

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "local") {
    return
  }

  const relevant =
    Object.hasOwn(changes, META_KEY) ||
    Object.keys(changes).some((key) => key.startsWith(WORK_KEY_PREFIX))

  if (relevant) {
    scheduleRefresh()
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
