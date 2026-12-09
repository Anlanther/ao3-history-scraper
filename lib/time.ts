import type { ParsedLastVisited } from "./types"

export function nowIso(): string {
  return new Date().toISOString()
}

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

const UNIT_MS: Record<string, number> = {
  minute: MINUTE,
  hour: HOUR,
  day: DAY,
  week: 7 * DAY,
  month: 30 * DAY,
  year: 365 * DAY
}

function normalize(raw: string): string {
  return raw
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.\s]+$/, "")
}

function parseRelative(text: string, now: Date): ParsedLastVisited | null {
  const lower = text.toLowerCase()

  if (/^less than a minute( ago)?$/.test(lower)) {
    return {
      at: new Date(now.getTime() - 30 * 1000).toISOString(),
      precision: "relative"
    }
  }

  const match = lower.match(
    /^(?:about |almost |over |more than )?(\d+|an?|one|half a)\s*(minute|hour|day|week|month|year)s?(?: ago)?$/
  )

  if (!match) {
    return null
  }

  const amountText = match[1]
  const unit = match[2]

  if (!amountText || !unit) {
    return null
  }

  let amount: number

  if (amountText === "a" || amountText === "an" || amountText === "one") {
    amount = 1
  } else if (amountText === "half a") {
    amount = 0.5
  } else {
    amount = Number(amountText)
  }

  if (!Number.isFinite(amount) || amount < 0) {
    return null
  }

  const unitMs = UNIT_MS[unit]

  if (!unitMs) {
    return null
  }

  return {
    at: new Date(now.getTime() - amount * unitMs).toISOString(),
    precision: "relative"
  }
}

export function parseLastVisited(
  rawValue: string,
  now: Date = new Date()
): ParsedLastVisited {
  const raw = normalize(rawValue)

  if (!raw) {
    return { at: null, precision: "unknown" }
  }

  const relative = parseRelative(raw, now)

  if (relative) {
    return relative
  }

  const parsed = Date.parse(raw)

  if (!Number.isNaN(parsed)) {
    return { at: new Date(parsed).toISOString(), precision: "date" }
  }

  return { at: null, precision: "unknown" }
}
