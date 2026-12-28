/**
 * How catalog values read on a page. Pure and client-safe. Every public page,
 * card and player formats through here so the same value never reads two
 * ways (the arrangement OG card used to say "1 2" where the page said
 * "Grade 1-2").
 */

/** `m:ss`, seconds floored. */
export function clock(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

/** A part's stored length: `m:ss`, or an em dash when unknown (missing or 0). */
export function durationLabel(seconds: number | null | undefined): string {
  return seconds && seconds > 0 ? clock(seconds) : '—'
}

/** A media element's position or length: `m:ss`, `0:00` before metadata loads. */
export function playerTime(seconds: number): string {
  return Number.isFinite(seconds) ? clock(Math.max(0, seconds)) : '0:00'
}

const GRADE_LABELS: Record<string, string> = { '1_2': 'Grade 2 and under', '3_4': 'Grade 3–4', '5_plus': 'Grade 5+' }

/** `grade_band` → "Grade 2 and under" / "Grade 3–4" / "Grade 5+"; null when unset. */
export function gradeLabel(grade: string | null | undefined): string | null {
  return grade ? GRADE_LABELS[grade] ?? null : null
}

const ENSEMBLE_LABELS: Record<string, string> = {
  small: 'Small Ensemble',
  medium: 'Medium Ensemble',
  large: 'Large Ensemble',
}

/** `ensemble_size` → "Small Ensemble" etc.; null when unset. */
export function ensembleLabel(size: string | null | undefined): string | null {
  return size ? ENSEMBLE_LABELS[size] ?? null : null
}

/** A show's difficulty (already Beginner/Intermediate/Advanced in the DB) for a card. */
export function difficultyLabel(difficulty: string | null | undefined): string {
  return difficulty || 'Not specified'
}

/**
 * A card's lead: whole sentences from the start of a description until there
 * are at least `minChars`, so a card never ends mid-thought or on a bare
 * "Jump in!". Text with no sentence ending comes back whole (the card clamps).
 */
export function leadSentences(text: string | null | undefined, minChars = 80): string {
  // Typed "--" or "---" reads as a dash.
  const clean = (text ?? '').replace(/\s+/g, ' ').replace(/\s*-{2,3}\s*/g, ' — ').trim()
  // Split after ., ! or ? (and any closing quote) followed by a space.
  const sentences = clean ? clean.split(/(?<=[.!?]["'”’)]*)\s+/) : []
  let lead = ''
  for (const sentence of sentences) {
    lead = lead ? `${lead} ${sentence}` : sentence
    if (lead.length >= minChars) break
  }
  return lead
}

const SHOW_CREDITS = [
  ['programCoordinator', 'Program coordinator'],
  ['windArranger', 'Winds arranger'],
  ['percussionArranger', 'Percussion arranger'],
  ['soundDesigner', 'Sound designer'],
  ['drillWriter', 'Drill writer'],
] as const

type ShowCreditFields = Partial<Record<(typeof SHOW_CREDITS)[number][0], string | null>>

/** A show's filled credits, in sentence case (DESIGN.md); blank ones are left out. */
export function showCredits(show: ShowCreditFields): { label: string; value: string }[] {
  return SHOW_CREDITS.flatMap(([key, label]) => {
    const value = show[key]?.trim()
    return value ? [{ label, value }] : []
  })
}
