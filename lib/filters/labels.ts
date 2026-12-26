import type { FilterCondition, SortCondition } from './types'

/**
 * How catalog filter values and sorts read to a visitor. Pure and client-safe:
 * the sidebar, the chips above the grid and the show cards all ask here, so a
 * value never reads two ways.
 */

/** `ensemble_size` as the catalog says it. Matches the "Small Band" tag the shows already carry. */
const BAND_SIZE_LABELS: Record<string, string> = {
  small: 'Small band',
  medium: 'Medium band',
  large: 'Large band',
}

/** "Small band" / "Medium band" / "Large band"; null when unset or unknown. */
export function bandSizeLabel(size: string | null | undefined): string | null {
  return size ? BAND_SIZE_LABELS[size] ?? null : null
}

const GRADE_LABELS: Record<string, string> = { '1_2': 'Grade 1–2', '3_4': 'Grade 3–4', '5_plus': 'Grade 5+' }

/** One filter value as a visitor reads it ("Small band", "Ballad", "Grade 3–4"). */
export function optionLabel(fieldKey: string, value: unknown): string {
  const text = String(value ?? '')
  if (fieldKey === 'ensembleSize') return bandSizeLabel(text) ?? text
  if (fieldKey === 'grade') return GRADE_LABELS[text] ?? text
  return text
}

/** A condition's values joined for a chip: "Beginner, Intermediate". */
export function conditionLabel(condition: FilterCondition): string {
  const values = Array.isArray(condition.values) ? condition.values : [condition.value]
  return values.map((v) => optionLabel(condition.field, v)).join(', ')
}

/** A sort a visitor can pick: the URL form (`-popularity`) and its label. */
export interface SortOption {
  value: string
  label: string
  sort: SortCondition | null
}

/**
 * The orders the public catalog offers, in menu order. `null` is the default
 * order (lib/services/shows.ts SHOWS_DEFAULT_ORDER: newest year first, featured
 * first within a year).
 */
export const SHOW_SORT_OPTIONS: SortOption[] = [
  { value: 'default', label: 'Newest', sort: null },
  { value: '-popularity', label: 'Most popular', sort: { field: 'popularity', direction: 'desc' } },
  { value: 'duration', label: 'Shortest', sort: { field: 'duration', direction: 'asc' } },
  { value: '-duration', label: 'Longest', sort: { field: 'duration', direction: 'desc' } },
  { value: 'title', label: 'Title A–Z', sort: { field: 'title', direction: 'asc' } },
]

/**
 * `null` is lib/services/arrangements.ts ARRANGEMENTS_DEFAULT_ORDER: parts
 * staff marked Featured first, then by title (#131). Plain A–Z stays offered.
 */
export const ARRANGEMENT_SORT_OPTIONS: SortOption[] = [
  { value: 'default', label: 'Featured', sort: null },
  { value: '-year', label: 'Newest', sort: { field: 'year', direction: 'desc' } },
  { value: 'durationSeconds', label: 'Shortest', sort: { field: 'durationSeconds', direction: 'asc' } },
  { value: '-durationSeconds', label: 'Longest', sort: { field: 'durationSeconds', direction: 'desc' } },
  { value: 'title', label: 'Title A–Z', sort: { field: 'title', direction: 'asc' } },
  { value: '-title', label: 'Title Z–A', sort: { field: 'title', direction: 'desc' } },
]

/** The URL form of a sort list's first entry, or `default`. */
export function sortValue(sort: SortCondition[]): string {
  const first = sort[0]
  if (!first) return 'default'
  return first.direction === 'desc' ? `-${first.field}` : first.field
}

/** A sort's label for a chip ("Most popular"), falling back to the field name. */
export function sortLabel(sort: SortCondition, options: SortOption[] = SHOW_SORT_OPTIONS): string {
  const value = sort.direction === 'desc' ? `-${sort.field}` : sort.field
  return options.find((o) => o.value === value)?.label ?? `${sort.field} (${sort.direction === 'desc' ? 'high to low' : 'low to high'})`
}
