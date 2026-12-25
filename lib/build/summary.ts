import type { ArrangementScene } from '@/lib/validation/enums'
import type { CartLine } from './cart'

/**
 * What the builder says about a build as it grows: how long it runs and the
 * gentle nudges ("no closer yet"). Pure; nothing here blocks sending.
 */

export type BuildTotals = {
  movements: number
  /** Sum of the known lengths. */
  seconds: number
  /** Lines with no length on file (new custom pieces, parts without one). */
  unknownLengths: number
}

export function buildTotals(lines: CartLine[]): BuildTotals {
  let seconds = 0
  let unknownLengths = 0
  for (const line of lines) {
    const length = line.kind === 'arrangement' ? line.durationSeconds : null
    if (length && length > 0) seconds += length
    else unknownLengths += 1
  }
  return { movements: lines.length, seconds, unknownLengths }
}

const roleOf = (line: CartLine): ArrangementScene | null => (line.kind === 'arrangement' ? line.scene : line.role)

/** `7:30`, `8`, `7 min`, `about 8 minutes` → seconds; null when it does not read as a length. */
export function parseRuntime(value: string): number | null {
  const clock = value.match(/(\d{1,2}):([0-5]\d)/)
  if (clock) return Number(clock[1]) * 60 + Number(clock[2])
  const minutes = value.match(/(\d{1,2}(?:\.\d+)?)/)
  if (!minutes) return null
  const seconds = Math.round(Number(minutes[1]) * 60)
  return seconds > 0 ? seconds : null
}

export const MANY_MOVEMENTS = 4

/** Sentences for the side panel, most useful first. Empty when the build reads as a whole show. */
export function buildWarnings(lines: CartLine[], targetRuntime = ''): string[] {
  if (lines.length === 0) return []
  const warnings: string[] = []
  const roles = new Set(lines.map(roleOf))
  if (!roles.has('Opener')) warnings.push('No opener yet.')
  if (!roles.has('Closer')) warnings.push('No closer yet.')
  if (lines.length > MANY_MOVEMENTS) {
    warnings.push(`${lines.length} movements is a long show. Most run 3 or 4; we can help you cut.`)
  }
  const target = parseRuntime(targetRuntime)
  const { seconds, unknownLengths } = buildTotals(lines)
  if (target && unknownLengths === 0 && seconds > target + 30) {
    warnings.push('This runs longer than your target. Ask for a cut on a movement, or we will suggest one.')
  }
  if (lines.some((line) => line.kind === 'arrangement' && line.unavailable)) {
    warnings.push('One movement is no longer in the catalog. Remove it before you send.')
  }
  return warnings
}
