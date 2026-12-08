import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { parseImportFile } from "../lib/import"
import { getAllWorks, getWork, importWorks } from "../lib/storage"
import type { ExportWork } from "../lib/types"

type Store = Record<string, unknown>

function createChromeMock(store: Store) {
  return {
    runtime: {
      lastError: undefined
    },
    storage: {
      local: {
        get(
          keys: string | string[] | null,
          callback: (items: Record<string, unknown>) => void
        ) {
          if (keys === null) {
            callback({ ...store })
            return
          }

          if (typeof keys === "string") {
            callback({ [keys]: store[keys] })
            return
          }

          const items: Record<string, unknown> = {}

          for (const key of keys) {
            items[key] = store[key]
          }

          callback(items)
        },
        set(items: Record<string, unknown>, callback: () => void) {
          Object.assign(store, items)
          callback()
        },
        remove(keys: string | string[], callback: () => void) {
          const list = typeof keys === "string" ? [keys] : keys

          for (const key of list) {
            delete store[key]
          }

          callback()
        }
      }
    }
  }
}

function makeWork(overrides: Partial<ExportWork> = {}): ExportWork {
  return {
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
    inLatestHistory: true,
    ...overrides
  }
}

function makeFile(overrides: Record<string, unknown> = {}): unknown {
  return {
    schemaVersion: 1,
    exportedAt: "2026-12-08T13:00:00.000Z",
    extensionVersion: "0.1.0",
    account: "testuser",
    lastSyncedAt: "2026-12-08T12:00:00.000Z",
    works: [makeWork()],
    ...overrides
  }
}

describe("parseImportFile", () => {
  it("accepts a full export and preserves its fields", () => {
    const file = parseImportFile(makeFile())

    expect(file.schemaVersion).toBe(1)
    expect(file.account).toBe("testuser")
    expect(file.lastSyncedAt).toBe("2026-12-08T12:00:00.000Z")
    expect(file.works).toHaveLength(1)
    expect(file.works[0]).toMatchObject({
      workId: "100",
      visitCount: 3,
      inLatestHistory: true
    })
  })

  it("rejects a file without a works array", () => {
    expect(() => parseImportFile(makeFile({ works: undefined }))).toThrow(
      /works array/
    )
  })

  it("rejects an unsupported schema version", () => {
    expect(() => parseImportFile(makeFile({ schemaVersion: 2 }))).toThrow(
      /schema version/
    )
  })

  it("rejects a file that is not an object", () => {
    expect(() => parseImportFile([])).toThrow(/JSON object/)
  })

  it("rejects a work without a workId", () => {
    expect(() =>
      parseImportFile(makeFile({ works: [{ title: "No id" }] }))
    ).toThrow(/workId/)
  })

  it("coerces missing and loosely-typed fields", () => {
    const file = parseImportFile(
      makeFile({
        account: undefined,
        works: [
          {
            workId: 123,
            visitCount: -4,
            lastVisitedPrecision: "nonsense"
          }
        ]
      })
    )
    const work = file.works[0]

    expect(file.account).toBeNull()
    expect(work?.workId).toBe("123")
    expect(work?.visitCount).toBe(0)
    expect(work?.lastVisitedPrecision).toBe("unknown")
    expect(work?.title).toBe("")
    expect(work?.workUrl).toBe("https://archiveofourown.org/works/123")
    expect(work?.inLatestHistory).toBe(true)
  })

  it("keeps archived works and their removal timestamp", () => {
    const file = parseImportFile(
      makeFile({
        works: [
          makeWork({
            inLatestHistory: false,
            removedFromHistoryAt: "2026-12-08T12:00:00.000Z"
          })
        ]
      })
    )

    expect(file.works[0]?.inLatestHistory).toBe(false)
    expect(file.works[0]?.removedFromHistoryAt).toBe("2026-12-08T12:00:00.000Z")
  })
})

describe("importWorks", () => {
  let store: Store

  beforeEach(() => {
    store = {}
    vi.stubGlobal("chrome", createChromeMock(store))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("stores imported works under the account namespace", async () => {
    const imported = await importWorks(
      "testuser",
      [makeWork()],
      "2026-12-08T14:00:00.000Z"
    )

    expect(imported).toBe(1)
    expect(Object.keys(store)).toEqual(["ao3hs:account:v1:testuser:work:100"])

    const work = await getWork("testuser", "100")

    expect(work).toMatchObject({
      workId: "100",
      visitCount: 3,
      inLatestHistory: true,
      firstSyncedAt: "2026-11-01T00:00:00.000Z",
      lastSyncedAt: "2026-12-08T12:00:00.000Z",
      lastSeenJobId: "import:2026-12-08T14:00:00.000Z"
    })
  })

  it("preserves firstSyncedAt when re-importing over a real sync", async () => {
    store["ao3hs:account:v1:testuser:work:100"] = {
      ...makeWork(),
      schemaVersion: 1,
      firstSyncedAt: "2026-01-01T00:00:00.000Z",
      lastSeenJobId: "job-1"
    }

    await importWorks(
      "testuser",
      [makeWork({ firstSyncedAt: "2026-12-08T12:00:00.000Z", visitCount: 9 })],
      "2026-12-08T14:00:00.000Z"
    )

    const work = await getWork("testuser", "100")

    expect(work?.firstSyncedAt).toBe("2026-01-01T00:00:00.000Z")
    expect(work?.visitCount).toBe(9)
    expect(work?.lastSeenJobId).toBe("job-1")
  })

  it("respects archived state from the file", async () => {
    await importWorks(
      "testuser",
      [
        makeWork({
          workId: "200",
          inLatestHistory: false,
          removedFromHistoryAt: "2026-12-08T12:00:00.000Z"
        })
      ],
      "2026-12-08T14:00:00.000Z"
    )

    const work = await getWork("testuser", "200")

    expect(work?.inLatestHistory).toBe(false)
    expect(work?.removedFromHistoryAt).toBe("2026-12-08T12:00:00.000Z")
  })

  it("writes large imports in chunks", async () => {
    const works = Array.from({ length: 250 }, (_value, index) =>
      makeWork({ workId: String(1000 + index) })
    )

    const imported = await importWorks(
      "testuser",
      works,
      "2026-12-08T14:00:00.000Z"
    )

    expect(imported).toBe(250)

    const stored = await getAllWorks("testuser")

    expect(stored).toHaveLength(250)
  })
})
