import type { Author, ExportFile, ExportWork } from "./types"

const PRECISIONS = new Set<ExportWork["lastVisitedPrecision"]>([
  "relative",
  "date",
  "unknown"
])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function asString(value: unknown): string | null {
  return typeof value === "string" ? value : null
}

function asNonEmptyString(value: unknown): string | null {
  if (typeof value !== "string") {
    return null
  }

  const trimmed = value.trim()

  return trimmed.length > 0 ? trimmed : null
}

function asWorkId(value: unknown): string | null {
  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim()
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value)
  }

  return null
}

function asCount(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return Math.floor(value)
  }

  return 0
}

function parseAuthors(value: unknown): Author[] {
  if (!Array.isArray(value)) {
    return []
  }

  const authors: Author[] = []

  for (const entry of value) {
    if (!isRecord(entry)) {
      continue
    }

    const name = asNonEmptyString(entry.name)

    if (!name) {
      continue
    }

    const url = asNonEmptyString(entry.url)
    const author: Author = { name }

    if (url) {
      author.url = url
    }

    authors.push(author)
  }

  return authors
}

function parseWork(
  value: unknown,
  index: number,
  fallbackTime: string
): ExportWork {
  if (!isRecord(value)) {
    throw new Error(`Work ${index + 1} is not a JSON object.`)
  }

  const workId = asWorkId(value.workId)

  if (!workId) {
    throw new Error(`Work ${index + 1} is missing a valid workId.`)
  }

  const precision = asString(value.lastVisitedPrecision)
  const removedFromHistoryAt = asString(value.removedFromHistoryAt)
  const work: ExportWork = {
    workId,
    title: asString(value.title) ?? "",
    authors: parseAuthors(value.authors),
    workUrl:
      asNonEmptyString(value.workUrl) ??
      `https://archiveofourown.org/works/${workId}`,
    visitCount: asCount(value.visitCount),
    lastVisitedRaw: asString(value.lastVisitedRaw) ?? "",
    lastVisitedAt: asString(value.lastVisitedAt),
    lastVisitedPrecision:
      precision &&
      PRECISIONS.has(precision as ExportWork["lastVisitedPrecision"])
        ? (precision as ExportWork["lastVisitedPrecision"])
        : "unknown",
    updateAvailable: value.updateAvailable === true,
    firstSyncedAt: asString(value.firstSyncedAt) ?? fallbackTime,
    lastSyncedAt: asString(value.lastSyncedAt) ?? fallbackTime,
    inLatestHistory: value.inLatestHistory !== false
  }

  if (removedFromHistoryAt) {
    work.removedFromHistoryAt = removedFromHistoryAt
  }

  return work
}

/**
 * Validates and normalizes an uploaded JSON export.
 *
 * Values are coerced into the export shape so files written by older builds
 * (or trimmed by hand) can still be imported. Structural problems throw.
 */
export function parseImportFile(value: unknown): ExportFile {
  if (!isRecord(value)) {
    throw new Error("The selected file is not a JSON object.")
  }

  const schemaVersion = value.schemaVersion

  if (schemaVersion !== undefined && schemaVersion !== 1) {
    throw new Error(
      `Unsupported schema version ${String(
        schemaVersion
      )}. Only schema version 1 exports can be imported.`
    )
  }

  if (!Array.isArray(value.works)) {
    throw new Error("The selected file does not contain a works array.")
  }

  const exportedAt = asString(value.exportedAt) ?? new Date().toISOString()
  const works = value.works.map((work, index) =>
    parseWork(work, index, exportedAt)
  )

  return {
    schemaVersion: 1,
    exportedAt,
    extensionVersion: asString(value.extensionVersion) ?? "unknown",
    account: asNonEmptyString(value.account),
    lastSyncedAt: asString(value.lastSyncedAt),
    works
  }
}
