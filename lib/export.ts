import type { ExportFile, ExportInput, ExportWork } from "./types"

export function buildExportFile(input: ExportInput): ExportFile {
  const exportedAt = input.exportedAt ?? new Date()
  const works: ExportWork[] = input.works
    .map((work) => {
      const {
        lastSeenJobId: _lastSeenJobId,
        schemaVersion: _schemaVersion,
        ...rest
      } = work

      return rest
    })
    .sort((left, right) => {
      const leftDate = left.lastVisitedAt ?? ""
      const rightDate = right.lastVisitedAt ?? ""

      if (leftDate !== rightDate) {
        return rightDate.localeCompare(leftDate)
      }

      return left.title.localeCompare(right.title)
    })

  return {
    schemaVersion: 1,
    exportedAt: exportedAt.toISOString(),
    extensionVersion: input.extensionVersion,
    account: input.username,
    lastSyncedAt: input.lastSyncedAt,
    works
  }
}

export function exportFilename(
  username: string | null,
  date: Date = new Date()
): string {
  const safeUsername = (username ?? "account").replace(/[^a-z0-9_-]+/gi, "-")
  const day = date.toISOString().slice(0, 10)

  return `ao3-history-${safeUsername}-${day}.json`
}
