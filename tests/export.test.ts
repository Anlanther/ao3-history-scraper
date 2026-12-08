import { describe, expect, it } from "vitest"

import { buildExportFile, exportFilename } from "../lib/export"
import type { StoredWork } from "../lib/types"

function makeWork(overrides: Partial<StoredWork>): StoredWork {
  return {
    schemaVersion: 1,
    workId: "100",
    title: "Example Work",
    authors: [{ name: "Alice" }],
    workUrl: "https://archiveofourown.org/works/100",
    visitCount: 3,
    lastVisitedRaw: "2 days",
    lastVisitedAt: "2026-12-06T12:00:00.000Z",
    lastVisitedPrecision: "relative",
    updateAvailable: false,
    firstSyncedAt: "2026-11-01T00:00:00.000Z",
    lastSyncedAt: "2026-12-08T12:00:00.000Z",
    lastSeenJobId: "job-1",
    inLatestHistory: true,
    ...overrides
  }
}

describe("buildExportFile", () => {
  it("sorts by last visited and keeps archived works", () => {
    const archived = makeWork({
      workId: "200",
      title: "Archived Work",
      lastVisitedAt: "2026-12-07T12:00:00.000Z",
      inLatestHistory: false,
      removedFromHistoryAt: "2026-12-08T12:00:00.000Z"
    })
    const older = makeWork({
      workId: "300",
      title: "Older Work",
      lastVisitedAt: "2026-01-01T12:00:00.000Z"
    })

    const file = buildExportFile({
      username: "testuser",
      works: [older, archived],
      lastSyncedAt: "2026-12-08T12:00:00.000Z",
      extensionVersion: "0.1.0",
      exportedAt: new Date("2026-12-08T13:00:00.000Z")
    })

    expect(file.account).toBe("testuser")
    expect(file.works.map((work) => work.workId)).toEqual(["200", "300"])
    expect(file.works[0]?.inLatestHistory).toBe(false)
    expect(file.works[0]?.removedFromHistoryAt).toBe("2026-12-08T12:00:00.000Z")
    expect("lastSeenJobId" in (file.works[0] ?? {})).toBe(false)
    expect("schemaVersion" in (file.works[0] ?? {})).toBe(false)
  })
})

describe("exportFilename", () => {
  it("sanitizes the username and includes the date", () => {
    expect(exportFilename("test/user", new Date("2026-12-08T12:00:00Z"))).toBe(
      "ao3-history-test-user-2026-12-08.json"
    )
  })
})
