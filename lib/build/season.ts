/**
 * The fall a new build is most likely for: the next one. It rolls over on
 * June 1, when this fall's shows are already written and directors start
 * asking about the year after. The director can change it.
 */
export function buildSeason(now: Date = new Date()): string {
  const year = now.getFullYear()
  return String(now.getMonth() >= 5 ? year + 1 : year)
}

/** The seasons offered in the form: the default one and the two around it that still make sense. */
export function seasonChoices(now: Date = new Date()): string[] {
  const base = Number(buildSeason(now))
  return [base, base + 1, base + 2].map(String)
}
