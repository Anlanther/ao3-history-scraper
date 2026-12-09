# Architecture

## Overview

The extension has four runtime parts:

- `popup.tsx` provides the user actions and status UI, composed from the presentational components in `components/` and the state and action hooks in `hooks/`.
- `background.ts` is a thin entry that registers the handlers in `lib/background/`.
- `contents/ao3-history-sync.ts` is a thin entry that delegates the readings page sync to `lib/sync/`.
- `contents/ao3-listings.tsx` runs on AO3 search, tag, and listing pages and mounts a compact banner inside each matching result.

Shared logic lives in `lib/`:

- `lib/background/` owns sync-job orchestration, tab lifecycle, account detection, banner refresh, import handling, and message routing.
- `lib/sync/` owns the content-script sync loop, cancellation, page fetching, and final state transitions.
- `lib/parser/` parses history HTML into work records, exposed through the `lib/history-parser.ts` barrel.
- `lib/storage/` owns the storage schema, account namespacing, metadata, and work records, exposed through the `lib/storage.ts` barrel.
- `lib/time.ts` provides the shared ISO timestamp helper and converts AO3 last-visited labels.
- `lib/banners.ts` lists the URL match patterns shared by the listing banner content script and the background refresh logic, resolves work IDs from listing blurbs, and detects the AO3 page theme for banners.
- `lib/format.ts` formats numbers and dates for the popup.
- `lib/chrome.ts` wraps the Chrome tab and message helpers used by the popup.
- `lib/export.ts` builds the JSON export.
- `lib/import.ts` validates and normalizes uploaded export files.
- `lib/types/` defines shared types, one per file, with closely related types grouped together (for example the message union and its members).

The extension is built with Plasmo 0.90.5, React 19, and strict TypeScript.
Styling uses plain CSS and Shadow DOM rather than a utility framework.

## Sync flow

1. The popup sends `START_SYNC` to the background worker.
2. The background creates a temporary inactive AO3 tab.
3. `chrome.scripting.executeScript` reads the AO3 greeting to detect the logged-in username.
4. If AO3 shows a Cloudflare challenge, the background stops, keeps the tab open, and activates it so the user can complete the check.
5. The background sets the sync status to `running` and navigates to `/users/<username>/readings#ao3hs-job=<jobId>`.
6. The readings content script reads the job ID from the URL hash and removes it with `history.replaceState`.
7. The content script validates the visible greeting against the expected username.
8. Page 1 is parsed from the existing DOM.
9. Later pages are fetched with same-origin `fetch` and parsed with `DOMParser`.
10. Each page is written to storage immediately.
11. On a complete sync, works from the same account that were not seen in the job are marked `inLatestHistory: false`.
12. The content script updates the final sync state and asks the background to close the tab.

If the user cancels, the background marks the job cancelled and closes the sync tab.
If the tab is closed or navigates away, the background marks the job interrupted.
On startup, the background also detects missing or stale sync tabs and marks the previous job interrupted.

## Pagination and parsing

The parser reads the AO3 history list `ol.reading.work.index.group`.
For each entry it reads:

- Work ID from `li#work_<id>` or the title link.
- Title from the work link.
- Author names and URLs from `a[rel="author"]`.
- Visit count from `Visited once` or `Visited N times`.
- Last visited value from the viewed heading.
- Update markers such as `(Update available.)`.

Marked for Later entries are skipped.
Deleted works are skipped because AO3 does not expose a work ID for them.

Pagination follows `rel="next"` links when available.
A numeric `?page=` fallback is used when the next link is missing.
The sync stops when there is no next page, a page repeats, or the safety page limit is reached.

## Visit counts and dates

AO3 history already contains the exact personal visit count, so no browser-history permission is used.

The last visited value is AO3's own label:

- Visits within 30 days use relative text such as `2 days`.
- Older visits use a date only, such as `Mon, 08 Dec 2025`.

The extension stores the raw AO3 label and a best-effort ISO timestamp.
The banner uses the raw label because AO3's relative text is what the account sees.
The export includes both the raw label and the derived timestamp.

## Storage model

Metadata lives under:

```text
ao3hs:meta:v1
```

Work records live under:

```text
ao3hs:account:v1:<encodedUsername>:work:<workId>
```

This namespacing keeps statistics separate when the user switches AO3 accounts.

A work record contains:

```ts
type StoredWork = {
  workId: string
  title: string
  authors: { name: string; url?: string }[]
  workUrl: string
  visitCount: number
  lastVisitedRaw: string
  lastVisitedAt: string | null
  lastVisitedPrecision: "relative" | "date" | "unknown"
  updateAvailable: boolean
  schemaVersion: 1
  firstSyncedAt: string
  lastSyncedAt: string
  lastSeenJobId: string
  inLatestHistory: boolean
  removedFromHistoryAt?: string
}
```

Records removed from AO3 history are retained.
They are excluded from banners by the `inLatestHistory` check but remain in the JSON export.
That retained state is what the popup reports as `Archived`.
Archiving preserves visit counts and dates that AO3 drops when entries roll off the history pages or works are deleted.

## Banner behavior

Banners are shown only in AO3 search and listing results, not on individual work pages.
A banner only appears when:

- A record exists for the active account.
- `visitCount` is at least 1.
- `inLatestHistory` is true.

The banner renders inside a Shadow DOM.
This prevents AO3 skins from styling the banner and prevents the banner styles from leaking into AO3.

The banner updates when its work record changes in storage.
It also responds to the popup refresh message.

## Listing banners

The listing content script matches search and listing pages: `/works`, tag lists, user works and bookmarks, collections, and series.
It scans `li.blurb` elements and resolves each work ID from the blurb id or the work link.
For every result with a qualifying record it inserts a compact banner above the result header.

Records that are missing, have no visits, or are archived are skipped.
This script also reacts to storage changes and the popup refresh message, so a sync or import updates open listing tabs without a reload.

## Refresh and re-injection

The popup refresh button asks the background to update every open AO3 listing tab.

For each tab, the background first sends `REFRESH_BANNERS`.
If the content script is missing, the background matches the tab URL against the extension manifest and injects every content script whose match pattern applies with `chrome.scripting.executeScript`.

This makes refresh work for tabs that were open before the extension was installed.

## Rate limiting and Cloudflare

The sync is intentionally conservative:

- One request at a time.
- A randomized delay of roughly 1.3 to 2.2 seconds between pages.
- Only history HTML is fetched, not page assets.
- `429` and `503` responses respect `Retry-After` with bounded backoff.
- A single-sync lock prevents concurrent jobs.
- Long waits use one timer per page instead of a chain of short timers, which avoids Chrome's hidden-tab timer throttling.

Cloudflare challenge pages are detected on initial page load, fetched pages, and non-success responses.
When a challenge is found, the sync stops with an actionable error and the AO3 tab is activated for the user to complete the check.
The extension never attempts to bypass Cloudflare.
