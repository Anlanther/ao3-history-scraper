const AUTHOR_PATH_RE = /^\/users\/([^/?#]+)/

export function detectUsernameFromDocument(doc: Document): string | null {
  const greetingLink = doc.querySelector<HTMLAnchorElement>(
    "#greeting a[href*='/users/']"
  )
  const href = greetingLink?.getAttribute("href")

  if (!href) {
    return null
  }

  const match = href.match(AUTHOR_PATH_RE) ?? href.match(/\/users\/([^/?#]+)/)

  if (!match?.[1]) {
    return null
  }

  try {
    return decodeURIComponent(match[1])
  } catch {
    return match[1]
  }
}
