import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  getAllWorks,
  getWork,
  markUnseenWorks,
  upsertWorks
} from "../lib/storage"
import type { ParsedWork } from "../lib/types"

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

function makeParsedWork(overrides: Partial<ParsedWork> = {}): ParsedWork {
  return {
    workId: "100",
    title: "Example Work",
    authors: [
      { name: "Alice", url: "https://archiveofourown.org/users/alice" }
    ],
    workUrl: "https://archiveofourown.org/works/100",
    visitCount: 3,
    lastVisitedRaw: "2 days",
    lastVisitedAt: "2026-12-06T12:00:00.000Z",
    lastVisitedPrecision: "relative",
    updateAvailable: false,
    ...overrides
  }
}

describe("storage", () => {
  let store: Store

  beforeEach(() => {
    store = {}
    vi.stubGlobal("chrome", createChromeMock(store))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("stores works under an account namespace", async () => {
    const saved = await upsertWorks(
      "testuser",
      [makeParsedWork()],
      "job-1",
      "2026-12-08T12:00:00.000Z"
    )

    expect(saved).toBe(1)
    expect(Object.keys(store)).toEqual(["ao3hs:account:v1:testuser:work:100"])

    const work = await getWork("testuser", "100")

    expect(work).toMatchObject({
      workId: "100",
      visitCount: 3,
      inLatestHistory: true,
      lastSeenJobId: "job-1",
      firstSyncedAt: "2026-12-08T12:00:00.000Z"
    })
  })

  it("preserves firstSyncedAt across later syncs", async () => {
    await upsertWorks(
      "testuser",
      [makeParsedWork()],
      "job-1",
      "2026-12-08T12:00:00.000Z"
    )
    await upsertWorks(
      "testuser",
      [makeParsedWork({ visitCount: 4 })],
      "job-2",
      "2026-12-09T12:00:00.000Z"
    )

    const work = await getWork("testuser", "100")

    expect(work?.visitCount).toBe(4)
    expect(work?.firstSyncedAt).toBe("2026-12-08T12:00:00.000Z")
    expect(work?.lastSyncedAt).toBe("2026-12-09T12:00:00.000Z")
    expect(work?.lastSeenJobId).toBe("job-2")
  })

  it("marks works missing from a complete sync as archived", async () => {
    await upsertWorks(
      "testuser",
      [
        makeParsedWork({ workId: "100" }),
        makeParsedWork({ workId: "200", title: "Second Work" })
      ],
      "job-1",
      "2026-12-08T12:00:00.000Z"
    )

    const removed = await markUnseenWorks(
      "testuser",
      "job-2",
      "2026-12-09T12:00:00.000Z"
    )

    expect(removed).toBe(2)

    const works = await getAllWorks("testuser")

    expect(works.every((work) => work.inLatestHistory === false)).toBe(true)
    expect(
      works.every(
        (work) => work.removedFromHistoryAt === "2026-12-09T12:00:00.000Z"
      )
    ).toBe(true)
  })

  it("does not archive works seen in the current sync", async () => {
    await upsertWorks(
      "testuser",
      [makeParsedWork({ workId: "100" })],
      "job-2",
      "2026-12-09T12:00:00.000Z"
    )

    const removed = await markUnseenWorks(
      "testuser",
      "job-2",
      "2026-12-09T12:00:00.000Z"
    )

    expect(removed).toBe(0)

    const work = await getWork("testuser", "100")

    expect(work?.inLatestHistory).toBe(true)
  })
})
