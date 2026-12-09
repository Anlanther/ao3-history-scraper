# Data Import

The popup's **Import JSON** action loads a previously downloaded export back into the extension.
Use it to restore your statistics on a new machine, after clearing extension data, or to reuse a scan without running it again.

## How to import

1. Open the extension popup.
2. Click **Import JSON**.
3. Select a file produced by **Download JSON**, or any file that follows the export schema in [data-export.md](./data-export.md).

The popup reports how many works were imported.
Stored data refreshes immediately, and open listing tabs pick up the new records through storage changes.

## What the importer accepts

The file must be a single JSON object that matches the export schema.
The importer validates and normalizes the input, then writes each work into local storage.

- `schemaVersion` must be `1` or omitted.
- `works` must be an array, and each entry must have a valid `workId`.
- Missing or loosely typed fields are filled with safe defaults so trimmed or hand-edited files still load.
- A work without a `workId` stops the import with an error.

## Account handling

Imported works are stored under an AO3 account namespace.

- If the extension already knows your account, that account is used.
- Otherwise the `account` field from the file is used.
- If neither is available, the import fails and asks you to sync once first.

When the extension has no account yet, the imported account becomes the active account.

## Merge behavior

Importing does not delete existing records and does not require a sync.
When an imported work already exists, the importer keeps the data that is more useful:

- `firstSyncedAt` keeps the earliest known timestamp.
- `inLatestHistory` and `removedFromHistoryAt` follow the file, so archived works stay archived.
- The internal `lastSeenJobId` is preserved, so a later real sync still archives works that drop out of history.

Large files are written in chunks, so exports with tens of thousands of works import without a separate scan.

## Notes

- The importer never contacts AO3.
- Archived works are included, matching the export behavior.
- Importing the same file twice is safe; it overwrites matching records instead of duplicating them.
