# AO3 History Scraper

A Plasmo Chrome extension that syncs your AO3 history and shows your personal visit statistics on AO3 listings you browse.

It reads AO3's own history page, stores the data locally, and adds a compact statistics line above works you have visited before in search and listing results.
The popup can trigger a new history sync, refresh listing banners, and download the stored records as JSON.

## Preview

The popup shows total works, visits, and archived records, and lets you sync history, refresh listing banners, or export and import your data.

![Popup showing works, visits, and archived counts with sync, refresh, export, and import buttons](./docs/assets/extension-body.png)

Visited works get a compact statistics line above the title in AO3 search and listing results.

![AO3 work list where each visited work has a statistics line with visit count, last visit, and sync date](./docs/assets/search-list.png)

## Quick start

```sh
npm install
npm run build
```

Load `build/chrome-mv3-prod` as an unpacked extension in `chrome://extensions`.
Log in to AO3 in the same Chrome profile, open the popup, and click **Sync AO3 history**.

The extension requires Chrome 102 or newer.
AO3 history must be enabled in your account preferences.

## Install a release build

Prebuilt zips are published on the [Releases page](https://github.com/Anlanther/ao3-history-scraper/releases).
Download the latest `ao3-history-scraper-v<version>-chrome.zip`, unzip it, and load the unzipped folder from `chrome://extensions` with **Developer mode** enabled.
A SHA-256 checksum is published alongside each zip.

## Documentation

Project documentation is stored in [`docs/`](./docs/).
See the [documentation index](./docs/index.md) for every document and a one-line summary of each.

- [Getting Started](./docs/getting-started.md)
- [Architecture](./docs/architecture.md)
- [Data Export](./docs/data-export.md)
- [Data Import](./docs/data-import.md)
- [Development](./docs/development.md)
- [Releasing](./docs/releasing.md)

## Privacy and permissions

All records stay in `chrome.storage.local`.
The extension does not use analytics, remote servers, or the Chrome browsing-history API.

It requests:

- `storage` to save history records.
- `scripting` to re-inject listing banners into already-open AO3 tabs.
- Host permission for `https://archiveofourown.org/*`.

## License

MIT. See [LICENSE](./LICENSE).
