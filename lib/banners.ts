export const LISTING_BANNER_MATCHES = [
  "https://archiveofourown.org/works",
  "https://archiveofourown.org/tags/*",
  "https://archiveofourown.org/users/*/works",
  "https://archiveofourown.org/users/*/bookmarks",
  "https://archiveofourown.org/collections/*/works",
  "https://archiveofourown.org/series/*"
]

export const BANNER_MATCHES = [...LISTING_BANNER_MATCHES]

export const LISTING_BLURB_SELECTOR = "li.blurb"

/**
 * Resolves the work ID for a listing result.
 *
 * AO3 tags work blurbs with an `id` such as `work_123`, but bookmark and other
 * blurb types use a different id prefix, so the work link is used as a fallback.
 */
export function workIdFromBlurb(blurb: Element): string | null {
  const idMatch = blurb.id.match(/^work_(\d+)$/)

  if (idMatch?.[1]) {
    return idMatch[1]
  }

  const link = blurb.querySelector<HTMLAnchorElement>('a[href*="/works/"]')
  const href = link?.getAttribute("href") ?? ""

  return href.match(/\/works\/(\d+)/)?.[1] ?? null
}

export function findListingBlurbs(root: ParentNode = document): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(LISTING_BLURB_SELECTOR))
}

function parseRgb(value: string): [number, number, number] | null {
  const match = value.match(/rgba?\(([^)]+)\)/)

  if (!match?.[1]) {
    return null
  }

  const parts = match[1].split(",").map((part) => Number(part.trim()))

  if (parts.length < 3) {
    return null
  }

  const alpha = parts[3]

  if (alpha !== undefined && alpha <= 0) {
    return null
  }

  const red = parts[0]
  const green = parts[1]
  const blue = parts[2]

  if (
    red === undefined ||
    green === undefined ||
    blue === undefined ||
    !Number.isFinite(red) ||
    !Number.isFinite(green) ||
    !Number.isFinite(blue)
  ) {
    return null
  }

  return [red, green, blue]
}

export function pageIsDark(): boolean | null {
  const candidates = [
    document.querySelector<HTMLElement>("#main"),
    document.body,
    document.documentElement
  ]

  for (const element of candidates) {
    if (!element) {
      continue
    }

    const rgb = parseRgb(getComputedStyle(element).backgroundColor)

    if (!rgb) {
      continue
    }

    const [red, green, blue] = rgb
    const luminance = (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255

    return luminance < 0.45
  }

  return null
}

export function applyBannerTheme(host: Element): void {
  const dark = pageIsDark()

  host.classList.toggle("ao3hs-dark", dark === true)
  host.classList.toggle("ao3hs-light", dark === false)
}
