/**
 * The day a perusal score belongs to: the calendar day in America/New_York,
 * where Bright Designs is. Both the daily cap and the date stamped on a page
 * use it, so "come back tomorrow" turns over at midnight Eastern.
 */
const TIME_ZONE = 'America/New_York'

/** `2026-12-26`, for the cap tables. */
export const scoreDay = (now: Date): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)

/** `December 26, 2026`, for the stamp. */
export const scoreDateLabel = (now: Date): string =>
  new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, year: 'numeric', month: 'long', day: 'numeric' }).format(now)
