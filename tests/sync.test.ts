import { afterEach, describe, expect, it } from "vitest"

import { isReadingsUrl, patternMatchesUrl } from "../lib/background/url"
import { CancelledError, SyncFailure, toSyncError } from "../lib/sync/errors"
import {
  assertNotCancelled,
  cancelActiveSession,
  createSyncSession,
  requestCancel,
  setActiveSession
} from "../lib/sync/session"
import { retryAfterMs } from "../lib/sync/timing"

function fakeResponse(headers: Record<string, string>): Response {
  return {
    headers: {
      get: (name: string) => headers[name.toLowerCase()] ?? null
    }
  } as unknown as Response
}

describe("background URL classification", () => {
  it("accepts a readings URL for the expected user", () => {
    expect(
      isReadingsUrl(
        "https://archiveofourown.org/users/testuser/readings",
        "testuser"
      )
    ).toBe(true)
    expect(
      isReadingsUrl(
        "https://archiveofourown.org/users/testuser/readings/",
        "testuser"
      )
    ).toBe(true)
  })

  it("rejects other users, paths, and origins", () => {
    expect(
      isReadingsUrl(
        "https://archiveofourown.org/users/other/readings",
        "testuser"
      )
    ).toBe(false)
    expect(
      isReadingsUrl(
        "https://archiveofourown.org/users/testuser/bookmarks",
        "testuser"
      )
    ).toBe(false)
    expect(
      isReadingsUrl("https://example.com/users/testuser/readings", "testuser")
    ).toBe(false)
  })

  it("matches content-script patterns against the origin and pathname", () => {
    expect(
      patternMatchesUrl(
        "https://archiveofourown.org/works/*",
        "https://archiveofourown.org/works/123/chapters/4"
      )
    ).toBe(true)
    expect(
      patternMatchesUrl(
        "https://archiveofourown.org/works",
        "https://archiveofourown.org/works/123"
      )
    ).toBe(false)
    expect(
      patternMatchesUrl(
        "https://archiveofourown.org/tags/*",
        "https://archiveofourown.org/works/123"
      )
    ).toBe(false)
  })
})

describe("retryAfterMs", () => {
  it("reads numeric seconds", () => {
    expect(retryAfterMs(fakeResponse({ "retry-after": "5" }))).toBe(5_000)
  })

  it("caps long waits at 30 seconds", () => {
    expect(retryAfterMs(fakeResponse({ "retry-after": "120" }))).toBe(30_000)
  })

  it("returns null without a header", () => {
    expect(retryAfterMs(fakeResponse({}))).toBeNull()
  })

  it("returns null for an unparseable header", () => {
    expect(retryAfterMs(fakeResponse({ "retry-after": "soon" }))).toBeNull()
  })
})

describe("sync session", () => {
  afterEach(() => {
    setActiveSession(null)
  })

  it("throws a CancelledError once cancelled", () => {
    const session = createSyncSession("job-1")

    assertNotCancelled(session)
    requestCancel(session)

    expect(() => assertNotCancelled(session)).toThrow(CancelledError)
  })

  it("cancels an active session only for the matching job", () => {
    const session = createSyncSession("job-1")
    setActiveSession(session)

    expect(cancelActiveSession("job-2")).toBe(false)
    expect(session.cancelRequested).toBe(false)

    expect(cancelActiveSession("job-1")).toBe(true)
    expect(session.cancelRequested).toBe(true)
  })
})

describe("toSyncError", () => {
  it("preserves SyncFailure details", () => {
    expect(
      toSyncError(new SyncFailure("RATE_LIMITED", "Slow down.", true))
    ).toEqual({
      code: "RATE_LIMITED",
      message: "Slow down.",
      retryable: true
    })
  })

  it("classifies storage failures separately from parse failures", () => {
    expect(toSyncError(new Error("quota exceeded")).code).toBe("STORAGE_ERROR")
    expect(toSyncError(new Error("unexpected markup")).code).toBe("PARSE_ERROR")
  })
})
