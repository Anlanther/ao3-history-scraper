# Getting Started

AO3 History Scraper is a Plasmo Chrome extension that syncs your AO3 account history and shows your visit statistics on works you open.

All data stays in the browser.
Nothing is sent to a third-party service.

## Requirements

- Google Chrome 102 or newer.
- An AO3 account that is logged in to the same Chrome profile.
- History enabled in your AO3 preferences.
- Node.js 24 or newer for building the extension from source.

## Build the extension

If you use nvm, select the Node version pinned in [`.nvmrc`](../.nvmrc):

```sh
nvm use
```

Install dependencies and create a production build:

```sh
npm install
npm run build
```

The unpacked extension is written to `build/chrome-mv3-prod`.
A packaged zip is available after running `npm run package`.

## Load the extension in Chrome

1. Open `chrome://extensions`.
2. Enable **Developer mode**.
3. Choose **Load unpacked**.
4. Select the `build/chrome-mv3-prod` directory.

After installing or reloading the extension, reload any AO3 tabs that were already open.

## Sync your history

1. Log in to AO3 in the same Chrome profile.
2. Open the extension popup.
3. Click **Sync AO3 history**.
4. Leave the temporary AO3 tab alone while the sync runs.

The extension opens a temporary inactive AO3 tab, detects the logged-in account, and reads `/users/<username>/readings`.
The tab closes automatically after a successful sync.
Use **Cancel sync** in the popup if the sync needs to stop.

## Use the fic banner

Open any AO3 work that appears in your current history.
The extension adds a compact line above the work:

`AO3 History - Visited 7 times - Last visited 2 days - Synced 8 Dec 2026`

The banner does not repeat the work title or author.
Works not in your current history do not get a banner.
Chapter pages and full-work pages use the same work ID, so they show the same banner.

Banners also appear inline on AO3 search, tag, and listing result pages such as `/works`, tag works lists, user works, bookmarks, collections, and series.
Each matching result shows the same statistics line directly inside its entry.
Tabs that were open before the extension was installed may need **Refresh fic banners** or a reload.

## Archived works

A work is archived when it was in your AO3 history during an earlier complete sync but is missing from the most recent one.
This happens when an entry rolls off your history pages, or when a work is deleted or made private.

Archived works are kept, not deleted.
They still count in exports and keep their visit counts and dates, but they are excluded from the `Works` and `Visits` totals and do not show banners.
Archiving exists so you do not lose the visit history AO3 itself drops.
If you only care about works currently listed on AO3, you can ignore the `Archived` count.

## Refresh open fic tabs

Click **Refresh fic banners** in the popup after a sync.
This re-applies stored statistics to all open AO3 fic tabs.
It also re-injects the content script into tabs that were open before the extension was installed.

The refresh action does not contact AO3.

## Download your statistics

Click **Download JSON** in the popup.
The file is named `ao3-history-<username>-YYYY-MM-DD.json`.
See [data-export.md](./data-export.md) for the schema.

## Import your statistics

Click **Import JSON** in the popup and select a previously downloaded export.
This restores stored works without scanning AO3 again.
See [data-import.md](./data-import.md) for account handling, merge behavior, and validation rules.

## Troubleshooting

- **Not logged in:** Log in to AO3 in the same Chrome profile and retry.
- **History disabled:** Enable history in AO3 preferences and retry.
- **Cloudflare check:** Complete the check in the AO3 tab opened by the extension, then retry.
- **Rate limited:** Wait a few minutes and retry.
- **Banner does not appear:** Confirm the work is in your current AO3 history, confirm history is enabled, and reload the AO3 tab after installing the extension.
- **Sync tab was closed:** Run the sync again from the popup.
- **Statistics look stale:** Visit counts update after the next completed sync.

## Permissions and privacy

- `storage` saves records in `chrome.storage.local`.
- `scripting` re-injects the banner into already-open AO3 tabs.
- The host permission for `https://archiveofourown.org/*` allows the extension to read AO3 pages.

The extension does not request the `history` or `downloads` permissions.
It does not use analytics or remote servers.
