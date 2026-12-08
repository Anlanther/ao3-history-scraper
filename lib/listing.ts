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
