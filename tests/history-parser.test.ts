import { readFileSync } from "node:fs"
import { resolve } from "node:path"

import { describe, expect, it } from "vitest"

import {
  detectUsernameFromDocument,
  parseHistoryPage
} from "../lib/history-parser"

const fixture = readFileSync(
  resolve(process.cwd(), "tests/fixtures/readings-page.html"),
  "utf8"
)

function makeDocument(): Document {
  return new DOMParser().parseFromString(fixture, "text/html")
}

describe("parseHistoryPage", () => {
  const now = new Date("2026-12-08T12:00:00.000Z")
  const url = "https://archiveofourown.org/users/testuser/readings"
  const result = parseHistoryPage(makeDocument(), url, now)

  it("detects the signed-in username", () => {
    expect(result.username).toBe("testuser")
    expect(detectUsernameFromDocument(makeDocument())).toBe("testuser")
  })

  it("skips marked-for-later and deleted entries", () => {
    expect(result.works.map((work) => work.workId)).toEqual(["100", "300"])
  })

  it("extracts title, authors, and canonical URL", () => {
    expect(result.works[0]).toMatchObject({
      workId: "100",
      title: "The Long Road Home",
      workUrl: "https://archiveofourown.org/works/100",
      authors: [
        {
          name: "Alice",
          url: "https://archiveofourown.org/users/alice/pseuds/Alice"
        },
        {
          name: "Bob",
          url: "https://archiveofourown.org/users/bob/pseuds/Bob"
        }
      ]
    })
  })

  it("extracts exact visit counts", () => {
    expect(result.works[0]?.visitCount).toBe(3)
    expect(result.works[1]?.visitCount).toBe(1)
  })

  it("extracts and normalizes last visited values", () => {
    expect(result.works[0]).toMatchObject({
      lastVisitedRaw: "2 days",
      lastVisitedAt: "2026-12-06T12:00:00.000Z",
      lastVisitedPrecision: "relative",
      updateAvailable: false
    })

    expect(result.works[1]?.lastVisitedRaw).toBe("Mon, 08 Dec 2025")
    expect(result.works[1]?.lastVisitedPrecision).toBe("date")
    expect(result.works[1]?.lastVisitedAt).not.toBeNull()
    expect(result.works[1]?.updateAvailable).toBe(true)
  })

  it("handles anonymous works without author links", () => {
    expect(result.works[1]?.authors).toEqual([])
  })

  it("finds the next history page", () => {
    expect(result.nextPageUrl).toBe(
      "https://archiveofourown.org/users/testuser/readings?page=2"
    )
    expect(result.page).toBe(1)
  })

  it("does not follow pagination to a different path", () => {
    const doc = makeDocument()

    doc.querySelectorAll(".pagination").forEach((nav) => nav.remove())

    const nav = doc.createElement("nav")
    const next = doc.createElement("a")

    nav.className = "pagination"
    next.setAttribute("rel", "next")
    next.setAttribute("href", "/works/123")
    nav.append(next)
    doc.body.append(nav)

    const isolated = parseHistoryPage(doc, url, now)

    expect(isolated.nextPageUrl).toBeNull()
  })
})
