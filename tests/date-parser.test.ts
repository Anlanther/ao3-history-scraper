import { describe, expect, it } from "vitest"

import { parseLastVisited } from "../lib/date-parser"

const now = new Date("2026-12-08T12:00:00.000Z")

describe("parseLastVisited", () => {
  it("parses relative minutes and hours", () => {
    expect(parseLastVisited("less than a minute", now)).toEqual({
      at: "2026-12-08T11:59:30.000Z",
      precision: "relative"
    })

    expect(parseLastVisited("about an hour", now)).toEqual({
      at: "2026-12-08T11:00:00.000Z",
      precision: "relative"
    })

    expect(parseLastVisited("3 hours", now)).toEqual({
      at: "2026-12-08T09:00:00.000Z",
      precision: "relative"
    })
  })

  it("parses relative days", () => {
    expect(parseLastVisited("2 days", now)).toEqual({
      at: "2026-12-06T12:00:00.000Z",
      precision: "relative"
    })

    expect(parseLastVisited("about a day", now)).toEqual({
      at: "2026-12-07T12:00:00.000Z",
      precision: "relative"
    })
  })

  it("parses absolute dates as date precision", () => {
    const parsed = parseLastVisited("Mon, 08 Dec 2025", now)

    expect(parsed.precision).toBe("date")
    expect(parsed.at).not.toBeNull()
  })

  it("returns unknown for unparseable values", () => {
    expect(parseLastVisited("", now)).toEqual({
      at: null,
      precision: "unknown"
    })

    expect(parseLastVisited("some time ago", now)).toEqual({
      at: null,
      precision: "unknown"
    })
  })
})
