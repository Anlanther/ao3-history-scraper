import { describe, expect, it } from "vitest"

import { findListingBlurbs, workIdFromBlurb } from "../lib/banners"

function blurb(html: string): HTMLElement {
  const element = document.createElement("li")
  element.className = "blurb"

  if (html) {
    element.innerHTML = html
  }

  return element
}

describe("workIdFromBlurb", () => {
  it("reads the work id element", () => {
    const element = blurb("")
    element.id = "work_123"

    expect(workIdFromBlurb(element)).toBe("123")
  })

  it("falls back to the work link for other blurb types", () => {
    const element = blurb(
      '<h4 class="heading"><a href="/works/789">Title</a></h4>'
    )
    element.id = "bookmark_456"

    expect(workIdFromBlurb(element)).toBe("789")
  })

  it("accepts chapter links", () => {
    const element = blurb('<a href="/works/555/chapters/1">Chapter</a>')

    expect(workIdFromBlurb(element)).toBe("555")
  })

  it("ignores links that are not works", () => {
    const element = blurb(
      '<a href="/users/alice">Alice</a><a href="/series/42">Series</a>'
    )

    expect(workIdFromBlurb(element)).toBeNull()
  })
})

describe("findListingBlurbs", () => {
  it("finds blurb elements in a listing", () => {
    const list = document.createElement("ol")
    list.className = "work index group"
    list.innerHTML =
      '<li class="blurb" id="work_1"></li>' +
      '<li class="blurb bookmark" id="bookmark_2"></li>' +
      '<li class="not-a-blurb"></li>'

    expect(findListingBlurbs(list)).toHaveLength(2)
  })
})
