import type { RefreshBannersResponse, ContentRefreshResponse } from "../types"
import { bannerScriptFilesForUrl } from "./url"
import { BANNER_TAB_HOST_PATTERN } from "./constants"

async function injectBannerScript(tabId: number, url: string): Promise<void> {
  const { js, css } = bannerScriptFilesForUrl(url)

  if (js.length === 0) {
    throw new Error("No AO3 content script matched this tab.")
  }

  if (css.length > 0) {
    await chrome.scripting.insertCSS({ target: { tabId }, files: css })
  }

  await chrome.scripting.executeScript({ target: { tabId }, files: js })
}

export async function refreshBanners(): Promise<RefreshBannersResponse> {
  const tabs = await chrome.tabs.query({ url: [BANNER_TAB_HOST_PATTERN] })

  let updated = 0
  let failed = 0

  for (const tab of tabs) {
    const url = tab.url ?? ""

    if (bannerScriptFilesForUrl(url).js.length === 0) {
      continue
    }

    if (tab.id === undefined) {
      failed += 1
      continue
    }

    try {
      const response = (await chrome.tabs.sendMessage(tab.id, {
        type: "REFRESH_BANNERS"
      })) as ContentRefreshResponse | undefined

      if (response?.ok) {
        updated += 1
      } else {
        failed += 1
      }
    } catch {
      try {
        await injectBannerScript(tab.id, url)
        updated += 1
      } catch {
        failed += 1
      }
    }
  }

  return { updated, failed }
}
