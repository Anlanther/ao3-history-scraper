# Development

## Stack

- Plasmo 0.90.5 with Manifest V3.
- React 19 for the popup and banner component.
- TypeScript with strict mode.
- Plain CSS for the popup.
- Shadow DOM with scoped CSS for the injected banner.
- Vitest with jsdom for parser, date, storage, and export tests.
- ESLint and Prettier.

## Scripts

```sh
npm run dev        # Plasmo development build
npm run build      # Production build
npm run package    # Zip the production build
npm run typecheck  # TypeScript
npm run lint       # ESLint
npm run test       # Vitest
npm run test:watch # Vitest watch mode
npm run check      # Prettier check, typecheck, lint, and tests
npm run format     # Prettier
```

Build outputs:

- `build/chrome-mv3-prod` for loading an unpacked extension.
- `build/chrome-mv3-prod.zip` after `npm run package`.

## Project structure

Content-script entry points stay thin and delegate their logic to `lib/`.
The `lib/background/`, `lib/sync/`, `lib/parser/`, and `lib/storage/` folders hold one responsibility per module, while `lib/background/register.ts` and the `lib/history-parser.ts` and `lib/storage.ts` barrels keep the entry points and tests stable.

Plasmo reads a content script's `config.matches` statically, so those arrays must stay literal in `contents/`.
Keep them in sync with `lib/banners.ts`, which the background uses when deciding which tabs to refresh.

```text
popup.tsx                         Popup UI
popup.css                         Popup styles
background.ts                     Thin entry that registers the background handlers
lib/background/                   Sync jobs, tab lifecycle, account detection, banners, import, messages
contents/ao3-history-sync.ts      Thin entry for the history sync content script
lib/sync/                         Sync loop, session and cancellation, page fetching, finalization
lib/parser/                       AO3 history HTML parsing
lib/history-parser.ts             Barrel re-exporting lib/parser
contents/ao3-listings.tsx         Listing page banner mounts
components/HistoryBanner.tsx      Banner component and scoped styles
components/Popup*.tsx             Popup header, stats, actions, and status components
components/Stat.tsx               Popup statistic cell
components/ErrorCard.tsx          Popup sync error card
components/Notice.tsx             Popup status notice
components/popup-types.ts         Shared popup UI types
hooks/                            Popup data loading, notice, and action hooks
lib/storage/                      Storage schema, account namespacing, metadata, and work records
lib/storage.ts                    Barrel re-exporting lib/storage
lib/time.ts                       Shared timestamp helper and AO3 date parsing
lib/banners.ts                    URL match patterns, listing work-ID resolution, and page theme detection
lib/format.ts                     Popup number and date formatting
lib/chrome.ts                     Popup Chrome tab and message helpers
lib/export.ts                     JSON export builder
lib/import.ts                     Import validation
lib/types/                        Types, one per file (grouped when tightly related)
tests/                            Unit tests and history fixture
docs/                             Project documentation
```

## Testing

The unit tests cover:

- Parsing titles, authors, visit counts, last visited values, update markers, pagination, anonymous works, Marked for Later entries, and deleted entries.
- Relative and absolute last-visited date parsing.
- Account namespacing, first-sync timestamps, and archival behavior.
- JSON export ordering, archived records, and removal of internal fields.

Run the full check suite before shipping:

```sh
npm run check
npm run build
npm run package
```

`npm run check` runs the Prettier check, `tsc --noEmit`, ESLint, and Vitest.
The same command runs in CI and in the release workflow.
See [releasing.md](./releasing.md) for how tagged releases are built and published.

## Manual end-to-end checklist

The authenticated AO3 flow cannot be exercised in this repository without a real AO3 account.
Verify it manually after loading the unpacked extension:

1. Log in to AO3 in the same Chrome profile.
2. Run a full sync from the popup.
3. Confirm the progress indicator advances and the sync tab closes.
4. Check the popup counts and last sync time.
5. Open a search or listing page containing works from history and confirm the banners.
6. Confirm a work not in history has no banner in the listing.
7. Confirm archived works have no banner in the listing.
8. Open several AO3 listing tabs and run **Refresh listing banners**.
9. Download the JSON and inspect the schema.
10. Test the not-logged-in and history-disabled states.
11. Test AO3's default skin and a dark skin.
12. Test cancellation during a sync.

## Limitations

- The parser targets the English AO3 interface.
- AO3 can rate-limit or challenge requests.
  The extension slows down, respects `Retry-After`, and surfaces an actionable error instead of bypassing Cloudflare.
- Very large histories take time because pages are fetched one at a time.
- Deleted works cannot be matched to a work ID and are skipped.
- Marked for Later entries are not stored.
- Statistics reflect the last completed sync.
  Visiting a fic afterward changes AO3's count, but the banner updates after the next sync.
- The banner only appears for works currently present in history.
  Archived records remain in storage and exports.
