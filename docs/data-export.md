# Data Export

The popup's **Download JSON** action exports the stored records for the active AO3 account.

The file name is:

```text
ao3-history-<username>-YYYY-MM-DD.json
```

The export is a single JSON object.
There is no pagination or compression.
Archived records are included.

## Schema

```json
{
  "schemaVersion": 1,
  "exportedAt": "2026-12-08T13:00:00.000Z",
  "extensionVersion": "0.1.0",
  "account": "username",
  "lastSyncedAt": "2026-12-08T12:00:00.000Z",
  "works": [
    {
      "workId": "123456",
      "title": "Work title",
      "authors": [
        {
          "name": "Author",
          "url": "https://archiveofourown.org/users/author/pseuds/Author"
        }
      ],
      "workUrl": "https://archiveofourown.org/works/123456",
      "visitCount": 7,
      "lastVisitedRaw": "2 days",
      "lastVisitedAt": "2026-12-06T12:00:00.000Z",
      "lastVisitedPrecision": "relative",
      "updateAvailable": false,
      "firstSyncedAt": "2026-12-08T12:00:00.000Z",
      "lastSyncedAt": "2026-12-08T12:00:00.000Z",
      "inLatestHistory": true
    }
  ]
}
```

## Top-level fields

| Field              | Type           | Meaning                                        |
| ------------------ | -------------- | ---------------------------------------------- |
| `schemaVersion`    | number         | Export format version.                         |
| `exportedAt`       | string         | ISO timestamp for when the file was generated. |
| `extensionVersion` | string         | Installed extension version.                   |
| `account`          | string or null | Active AO3 username at export time.            |
| `lastSyncedAt`     | string or null | Last completed sync time for the account.      |
| `works`            | array          | Work records for the active account.           |

## Work fields

| Field                  | Type             | Meaning                                                             |
| ---------------------- | ---------------- | ------------------------------------------------------------------- |
| `workId`               | string           | AO3 work ID.                                                        |
| `title`                | string           | Work title from AO3 history.                                        |
| `authors`              | array            | Author names and profile URLs. Anonymous works have an empty array. |
| `workUrl`              | string           | Canonical AO3 work URL.                                             |
| `visitCount`           | number           | AO3's personal visit count for the work.                            |
| `lastVisitedRaw`       | string           | Last visited label as AO3 displayed it.                             |
| `lastVisitedAt`        | string or null   | Best-effort ISO timestamp derived from the AO3 label.               |
| `lastVisitedPrecision` | string           | `relative`, `date`, or `unknown`.                                   |
| `updateAvailable`      | boolean          | Whether AO3 marked the work as updated.                             |
| `firstSyncedAt`        | string           | First time the extension stored the work.                           |
| `lastSyncedAt`         | string           | Last time the extension saw the work in history.                    |
| `inLatestHistory`      | boolean          | Whether the work was present in the last complete sync.             |
| `removedFromHistoryAt` | string, optional | When the work was first found missing from a complete sync.         |

## Notes

- Marked for Later entries are not stored and do not appear in exports.
- Deleted works do not appear because AO3 does not expose a work ID for them.
- `lastVisitedAt` is exact only when AO3 provides a parseable date.
  Relative labels such as `2 days` are converted using the sync time.
- Works with `inLatestHistory: false` remain in the export but no longer show banners.
- The export does not include internal job IDs.
