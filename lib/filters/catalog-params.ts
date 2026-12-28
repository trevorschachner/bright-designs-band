import type { FilterCondition, FilterField, FilterOperator, FilterState, SortCondition } from './types'

/**
 * The catalog's URL contract: how `/shows?…` and `/arrangements?…` (and the
 * matching `/api/...` list routes) turn a query string into a filter, and back.
 *
 * Pure and client-safe on purpose (no Drizzle import): the server page parses
 * with it, the filter islands serialise with it, so the two cannot disagree on
 * what a URL means.
 *
 * Query string:
 *   search   free text, trimmed, whitespace collapsed, at most 80 characters
 *   <enum>   one param per enum field, comma-separated, lower case
 *            (`difficulty=beginner,intermediate`, `size=small`); the name is
 *            the field's `param` or its key
 *   sort     `field` (ascending) or `-field` (descending), e.g. `sort=-popularity`
 *   filters  JSON array of { field, operator, value?, values? }: anything the
 *            flat params cannot say (old links, admin ranges). Still read, so
 *            links shared before the flat params keep working.
 *   sort     also still read as a JSON array of { field, direction }
 *   page     1-based page number
 *   limit    page size, 1..48
 *   featured "true" | "1" (shows only)
 *
 * Anything else is ignored. A condition or sort naming a field that is not in
 * the entity's filter definitions (lib/filters/filter-definitions.ts), or an
 * operator that field does not offer, is dropped rather than rejected: a stale
 * or hand-edited link renders the unfiltered catalog instead of an error page.
 * The bounds keep the number of distinct cache entries (one per serialised
 * filter) finite.
 */

export const MAX_LIMIT = 48
export const MAX_SEARCH_LENGTH = 80
const MAX_PAGE = 10_000
const MAX_CONDITIONS = 10
const MAX_VALUES = 20
const MAX_VALUE_LENGTH = 80

/** Page sizes the catalog offers. All within MAX_LIMIT. */
export const CATALOG_LIMIT_OPTIONS = [12, 24, 48] as const
export const CATALOG_DEFAULT_LIMIT = 24

export interface CatalogFilters {
  search?: string
  conditions: FilterCondition[]
  sort: SortCondition[]
  page: number
  limit: number
  featured?: boolean
}

/** URLSearchParams, or what a Next page receives as `await searchParams`. */
export type QueryInput =
  | URLSearchParams
  | { get(name: string): string | null }
  | Record<string, string | string[] | undefined>

export interface ParseOptions {
  /** The filter definitions: the allowlist of fields and their operators. */
  fields: FilterField[]
  defaultLimit?: number
  /** Whether `featured` is meaningful for this entity. */
  allowFeatured?: boolean
}

function reader(input: QueryInput): (name: string) => string | undefined {
  if (typeof (input as URLSearchParams).get === 'function') {
    return (name) => (input as { get(n: string): string | null }).get(name) ?? undefined
  }
  const record = input as Record<string, string | string[] | undefined>
  return (name) => {
    const v = record[name]
    return Array.isArray(v) ? v[0] : v
  }
}

/** Trim, collapse whitespace, cap at MAX_SEARCH_LENGTH. Empty becomes undefined. */
export function normalizeSearch(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const s = value.replace(/\s+/g, ' ').trim().slice(0, MAX_SEARCH_LENGTH).trim()
  return s || undefined
}

export function clampLimit(value: unknown, fallback: number = CATALOG_DEFAULT_LIMIT): number {
  const n = typeof value === 'number' ? value : parseInt(String(value ?? ''), 10)
  if (!Number.isFinite(n) || n < 1) return Math.min(fallback, MAX_LIMIT)
  return Math.min(Math.floor(n), MAX_LIMIT)
}

export function clampPage(value: unknown): number {
  const n = typeof value === 'number' ? value : parseInt(String(value ?? ''), 10)
  if (!Number.isFinite(n) || n < 1) return 1
  return Math.min(Math.floor(n), MAX_PAGE)
}

function parseJsonArray(raw: string | undefined): unknown[] {
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

type Scalar = string | number | boolean | null

function isScalar(v: unknown): v is Scalar {
  return v === null || ['string', 'number', 'boolean'].includes(typeof v)
}

function cleanScalar(v: Scalar): Scalar {
  return typeof v === 'string' ? v.slice(0, MAX_VALUE_LENGTH) : v
}

/** A number, or its decimal spelling, that the column can hold. */
function fitsNumber(v: Scalar, { integer, min, max }: NonNullable<FilterField['numeric']>): boolean {
  if (typeof v !== 'number' && !(typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v))) return false
  const n = Number(v)
  return n >= min && n <= max && (!integer || Number.isInteger(n))
}

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/

/** Whether an enum field may carry this value. */
function isMember(field: FilterField, v: Scalar): boolean {
  if (typeof v !== 'string') return false
  return field.openValues ? SLUG.test(v) : field.enumValues!.includes(v)
}

const LIST_OPERATORS = new Set(['in', 'notIn', 'between'])

/** Keeps a condition only if its field and operator are allowlisted; canonical key order. */
function cleanCondition(raw: unknown, fields: FilterField[]): FilterCondition | null {
  if (!raw || typeof raw !== 'object') return null
  const { field, operator, value, values } = raw as Record<string, unknown>
  const def = fields.find((f) => f.key === field)
  if (!def || typeof operator !== 'string' || !def.operators.includes(operator as FilterOperator)) return null

  // `value` stays undefined when `values` carries the operands; JSON drops it,
  // so the serialised form (and the cache key) has one spelling per filter.
  // An enum operand must be a member: anything else reaches a Postgres enum
  // comparison and fails the whole query ("invalid input value for enum").
  // Likewise a number column: 'abc' or an overflow fails the query.
  const member = (v: Scalar) => {
    if (def.numeric) return fitsNumber(v, def.numeric)
    return !def.enumValues || isMember(def, v)
  }
  const nullCheck = operator === 'isNull' || operator === 'isNotNull'
  const condition: FilterCondition = { field: def.key, operator: operator as FilterOperator, value: undefined }
  if (nullCheck) {
    condition.value = null
  } else if (Array.isArray(values)) {
    // A single-operand operator reads `value`, and would get none.
    if (!LIST_OPERATORS.has(operator)) return null
    const kept = values.filter(isScalar).slice(0, MAX_VALUES).map(cleanScalar).filter(member)
    if (kept.length === 0 || (operator === 'between' && kept.length !== 2)) return null
    condition.values = kept
  } else if (isScalar(value) && operator !== 'between') {
    const v = cleanScalar(value)
    if (!member(v)) return null
    condition.value = v
  } else {
    return null
  }
  return condition
}

/**
 * For a field with `maxValues`: one condition, that many distinct values. Repeated
 * `filters=` entries would otherwise get past the limit.
 */
function capConditions(conditions: FilterCondition[], fields: FilterField[]): FilterCondition[] {
  const seen = new Set<string>()
  return conditions.flatMap((condition) => {
    const max = fields.find((f) => f.key === condition.field)?.maxValues
    if (!max) return [condition]
    if (seen.has(condition.field)) return []
    seen.add(condition.field)
    return [condition.values ? { ...condition, values: [...new Set(condition.values)].slice(0, max) } : condition]
  })
}

/** Fields a list may be ordered by: allowlisted columns, never relations. */
function sortable(fields: FilterField[]): Set<string> {
  return new Set(fields.filter((f) => f.type !== 'relation' && f.type !== 'array' && !f.virtual).map((f) => f.key))
}

function cleanSort(raw: unknown, allowed: Set<string>): SortCondition | null {
  if (!raw || typeof raw !== 'object') return null
  const { field, direction } = raw as Record<string, unknown>
  if (typeof field !== 'string' || !allowed.has(field)) return null
  if (direction !== 'asc' && direction !== 'desc') return null
  return { field, direction }
}

/** Params the catalog itself uses; a field's flat param may not shadow them. */
const RESERVED_PARAMS = new Set(['search', 'filters', 'sort', 'page', 'limit', 'featured'])

/** The URL name of an enum field's flat param. */
export function flatParamName(field: FilterField): string {
  return field.param ?? field.key
}

/** Enum fields that get a flat `name=a,b` param. */
function flatFields(fields: FilterField[]): FilterField[] {
  return fields.filter(
    (f) => f.type === 'enum' && (f.openValues || f.enumValues?.length) && !RESERVED_PARAMS.has(flatParamName(f))
  )
}

/** `beginner,Intermediate` to the enum's own spellings, in the enum's order. Unknown values drop. */
function flatValues(raw: string, field: FilterField): string[] {
  const wanted = new Set(
    raw
      .split(',')
      .map((v) => v.trim().toLowerCase())
      .filter(Boolean)
  )
  // Sorted, so one set of open values is one cache entry.
  if (field.openValues) return [...wanted].filter((v) => isMember(field, v)).sort().slice(0, MAX_VALUES)
  return (field.enumValues ?? []).filter((v) => wanted.has(v.toLowerCase())).slice(0, field.maxValues)
}

/** A flat-param condition: an enum field, `in` or `equals`, every value a member. */
function isFlatCondition(condition: FilterCondition, field: FilterField | undefined): field is FilterField {
  if (!field || !flatFields([field]).length) return false
  if (condition.operator !== 'in' && condition.operator !== 'equals') return false
  const vals = condition.operator === 'in' ? condition.values ?? [] : [condition.value]
  return vals.length > 0 && vals.every((v) => isMember(field, v as Scalar))
}

/** `sort=-popularity,title` (flat) or the older JSON array. */
function parseSortParam(raw: string | undefined, allowed: Set<string>): SortCondition[] {
  if (!raw) return []
  const list: unknown[] = raw.trim().startsWith('[')
    ? parseJsonArray(raw)
    : raw.split(',').map((part) => {
        const p = part.trim()
        return p.startsWith('-') ? { field: p.slice(1), direction: 'desc' } : { field: p, direction: 'asc' }
      })
  return list
    .map((s) => cleanSort(s, allowed))
    .filter((s): s is SortCondition => s !== null)
    .slice(0, 2)
}

/** A query string (or Next `searchParams`) to bounded, allowlisted catalog filters. */
export function parseCatalogQuery(input: QueryInput, options: ParseOptions): CatalogFilters {
  const get = reader(input)
  const { fields, defaultLimit = CATALOG_DEFAULT_LIMIT, allowFeatured = false } = options
  const allowedSort = sortable(fields)

  // Flat enum params first; a JSON condition on the same field is then ignored.
  const flat: FilterCondition[] = []
  for (const field of flatFields(fields)) {
    const raw = get(flatParamName(field))
    if (!raw) continue
    const values = flatValues(raw.slice(0, MAX_VALUES * (MAX_VALUE_LENGTH + 1)), field)
    if (values.length > 0) flat.push({ field: field.key, operator: 'in', value: undefined, values })
  }
  const flatKeys = new Set(flat.map((c) => c.field))

  const conditions = capConditions(
    [
      ...flat,
      ...parseJsonArray(get('filters'))
        .map((c) => cleanCondition(c, fields))
        .filter((c): c is FilterCondition => c !== null && !flatKeys.has(c.field)),
    ],
    fields
  ).slice(0, MAX_CONDITIONS)
  const sort = parseSortParam(get('sort'), allowedSort)

  const filters: CatalogFilters = {
    search: normalizeSearch(get('search')),
    conditions,
    sort,
    page: clampPage(get('page')),
    limit: clampLimit(get('limit'), defaultLimit),
  }
  if (!filters.search) delete filters.search
  if (allowFeatured) {
    const featured = get('featured')
    if (featured && ['true', '1'].includes(featured.toLowerCase())) filters.featured = true
  }
  return filters
}

/**
 * Catalog filters to a query string (no leading `?`). Defaults are omitted, so
 * the unfiltered first page is the bare path.
 */
export function serializeCatalogQuery(
  state: Partial<FilterState> & { featured?: boolean },
  defaultLimit: number = CATALOG_DEFAULT_LIMIT,
  fields: FilterField[] = []
): string {
  const params = new URLSearchParams()
  const search = normalizeSearch(state.search)
  if (search) params.set('search', search)
  const rest: FilterCondition[] = []
  for (const condition of state.conditions ?? []) {
    const field = fields.find((f) => f.key === condition.field)
    if (isFlatCondition(condition, field)) {
      const vals = (condition.operator === 'in' ? condition.values! : [condition.value]) as string[]
      const ordered = field.openValues ? [...vals].sort() : field.enumValues!.filter((v) => vals.includes(v))
      params.set(flatParamName(field), ordered.map((v) => v.toLowerCase()).join(','))
    } else {
      rest.push(condition)
    }
  }
  if (rest.length > 0) params.set('filters', JSON.stringify(rest))
  if (state.sort && state.sort.length > 0) {
    params.set('sort', state.sort.map((s) => (s.direction === 'desc' ? `-${s.field}` : s.field)).join(','))
  }
  if (state.featured) params.set('featured', 'true')
  if (state.page && state.page > 1) params.set('page', String(state.page))
  if (state.limit && state.limit !== defaultLimit) params.set('limit', String(state.limit))
  return params.toString()
}

/** `basePath` plus the serialised query, or the bare path when there is none. */
export function catalogHref(
  basePath: string,
  state: Partial<FilterState> & { featured?: boolean },
  defaultLimit: number = CATALOG_DEFAULT_LIMIT,
  fields: FilterField[] = []
): string {
  const qs = serializeCatalogQuery(state, defaultLimit, fields)
  return qs ? `${basePath}?${qs}` : basePath
}

/** Total pages for a total and page size (at least 1 when there are rows). */
export function totalPagesFor(total: number, pageSize: number): number {
  if (total <= 0 || pageSize <= 0) return 0
  return Math.ceil(total / pageSize)
}
