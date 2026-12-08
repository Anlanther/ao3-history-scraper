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
